// 📥 28/12 — IMPORTAR SEM SERVIDOR (APK e "abre pelo index").
// O app pede /api/upload/extract-text (e /api/extract-text) ao servidor; no APK não existe servidor,
// por isso a importação dava erro. Aqui o próprio app lê o arquivo e devolve o MESMO formato do servidor:
//   /api/upload/extract-text  → { text, chars }            (vários arquivos, juntados com ---)
//   /api/extract-text         → { text, chars, filename }  (um arquivo)
// Lê: PDF (pdfjs), Word .docx (mammoth), TXT/MD/CSV/JSON/XML/HTML/RTF. Imagem e áudio: avisa o que fazer.

// 🧯 28/12-P: o app tem um leitor de PDF ANTIGO (3.11, do sk-porteiro.js) que se metia no novo (5.x):
// "The API version 5.x does not match the Worker version 3.11.174". Agora o leitor novo usa um motor (worker)
// SÓ DELE, criado aqui — nada de fora consegue trocar.
export async function abrirPdfIsolado(pdfjs: any, data: Uint8Array): Promise<any> {
  const g: any = globalThis; const salvo = g.pdfjsWorker;
  const versaoOk = !salvo || !salvo.WorkerMessageHandler || String(salvo.WorkerMessageHandler?.version || "") === String(pdfjs.version);
  if (!versaoOk) g.pdfjsWorker = undefined;
  let worker: any = null;
  let meuMotor = "";
  // @ts-ignore — o motor que vai junto no app, da MESMA versão (não o que outro código deixou na configuração global)
  try { meuMotor = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default; } catch { meuMotor = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`; }
  try { worker = new pdfjs.PDFWorker({ port: new Worker(meuMotor, { type: "module" }) }); } catch { worker = null; }
  if (!worker) pdfjs.GlobalWorkerOptions.workerSrc = meuMotor;
  try {
    return await pdfjs.getDocument(worker ? { data, worker } : { data }).promise;
  } catch (e: any) {
    if (worker && /does not match|Worker/i.test(String(e?.message))) {
      // última tentativa: o motor da internet, da MESMA versão
      const w2 = new pdfjs.PDFWorker({ port: new Worker(`https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`, { type: "module" }) });
      return await pdfjs.getDocument({ data, worker: w2 }).promise;
    }
    throw e;
  } finally { if (!versaoOk) g.pdfjsWorker = salvo; }
}

import { limparLigado, limparProcesso } from "./limpador";

async function lerPdf(buf: ArrayBuffer): Promise<string> {
  const pdfjs: any = await import("pdfjs-dist");
  try {
    // @ts-ignore — o Vite devolve o endereço do arquivo do "worker" que vai junto no app (funciona sem internet)
    const w = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
    pdfjs.GlobalWorkerOptions.workerSrc = w;
  } catch {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  }
  const doc = await abrirPdfIsolado(pdfjs, new Uint8Array(buf));
  const paginas: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const pg = await doc.getPage(i);
    const c = await pg.getTextContent();
    // junta respeitando as quebras de linha do PDF (hasEOL), para o texto não sair embolado
    let t = "";
    for (const it of c.items as any[]) { t += (it.str || ""); t += it.hasEOL ? "\n" : (it.str && !/\s$/.test(it.str) ? " " : ""); }
    paginas.push(t.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim());
  }
  // 🧹 28/12-T: com a peneira ligada, sai sem assinatura/rodapé do PJe/linhas repetidas de cada página
  const texto = limparLigado() ? limparProcesso(paginas).texto : paginas.join("\n\n");
  if (texto.replace(/\s/g, "").length < 30 && doc.numPages > 0) {
    return texto + "\n\n[AVISO: PDF pode conter páginas escaneadas (imagem). Para ler o texto da imagem, mande o PDF/foto para a IA com 📷 ou use o Google Lens.]";
  }
  return texto;
}

async function lerDocx(buf: ArrayBuffer): Promise<string> {
  const m: any = await import("mammoth");
  const mm = m.default || m;
  const r = await mm.extractRawText({ arrayBuffer: buf });
  return String(r.value || "");
}

function semTags(h: string) {
  return h.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

// 📚 28/12-J — ODT (LibreOffice/WPS) e EPUB (livro): são "zip" por dentro
async function abrirZip(buf: ArrayBuffer): Promise<any> { const m: any = await import("jszip"); return (m.default || m).loadAsync(buf); }
async function lerOdt(buf: ArrayBuffer): Promise<string> {
  const z = await abrirZip(buf); const x = await z.file("content.xml")?.async("string");
  if (!x) throw new Error("ODT sem content.xml");
  return semTags(x.replace(/<text:(p|h)\b/g, "\n<text:$1").replace(/<text:line-break\s*\/>/g, "\n").replace(/<text:tab\s*\/>/g, " "));
}
async function lerEpub(buf: ArrayBuffer): Promise<string> {
  const z = await abrirZip(buf);
  const nomes = Object.keys(z.files).filter((n) => /\.(x?html?)$/i.test(n)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const partes: string[] = []; for (const n of nomes) partes.push(semTags(await z.file(n).async("string")));
  return partes.filter(Boolean).join("\n\n");
}

export async function extrairArquivo(f: File): Promise<string> {
  const nome = f.name || "arquivo", ext = (nome.split(".").pop() || "").toLowerCase(), mime = f.type || "";
  if (["jpg", "jpeg", "png", "gif", "webp", "bmp", "heic", "tif", "tiff"].includes(ext) || mime.startsWith("image/")) {
    return `[IMAGEM: ${nome}]\n\nPara ler o texto da imagem sem servidor: mande a imagem direto para a IA (📷 no chat) — ela lê a foto — ou use o Google Lens e cole o texto.`;
  }
  if (["mp3", "wav", "m4a", "ogg", "opus", "flac", "aac", "mp4", "mov", "3gp", "webm"].includes(ext) || mime.startsWith("audio/") || mime.startsWith("video/")) {
    return `[ÁUDIO/VÍDEO: ${nome}]\n\nUse o botão 🎙 Transcrever na tela principal para virar texto.`;
  }
  const buf = await f.arrayBuffer();
  if (ext === "pdf" || mime === "application/pdf") return lerPdf(buf);
  if (ext === "docx" || mime.includes("officedocument.wordprocessingml")) return lerDocx(buf);
  if (ext === "odt" || mime.includes("opendocument.text")) return lerOdt(buf);
  if (ext === "epub" || mime.includes("epub")) return lerEpub(buf);
  if (ext === "doc") return "[Word antigo (.doc) não dá para ler sem servidor. Abra no Word/WPS e salve como .docx, ou PDF.]";
  const txt = new TextDecoder("utf-8").decode(buf);
  if (["html", "htm"].includes(ext) || mime.includes("html")) return semTags(txt);
  if (ext === "rtf" || mime.includes("rtf")) return txt.replace(/\\par[d]?/g, "\n").replace(/\{\\[^{}]*\}|\\[a-z]+-?\d* ?|[{}]/gi, "").replace(/\n{3,}/g, "\n\n").trim();
  if (ext === "xml" || mime.includes("xml")) return semTags(txt);
  return txt;
}

function resposta(obj: any, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });
}

// devolve uma Response se for pedido de importação; senão null
// 🛟 28/12-R — 2º CAMINHO: se ler aqui dentro falhar (ou for foto, PDF escaneado, .doc antigo…), o app pergunta
// sozinho ao MOTOR, se ele estiver ligado no Termux ou no PC (npm start → porta 8080). Ninguém precisa fazer nada.
const PRECISA_MOTOR = /^\[(IMAGEM|ÁUDIO|ERRO|Word antigo)|\[AVISO: PDF pode conter páginas escaneadas/;
let motorAchado: string | null | undefined;
async function acharMotor(): Promise<string | null> {
  if (motorAchado !== undefined) return motorAchado;
  const orig: typeof fetch = (window as any).__skFetchOriginal || fetch;
  let salvo = ""; try { salvo = (localStorage.getItem("sk_server_url") || localStorage.getItem("sk_motor_url") || "").replace(/\/$/, ""); } catch {}
  const lista = [...new Set([salvo, "http://127.0.0.1:8080", "http://localhost:8080"].filter(Boolean))];
  for (const base of lista) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1500);
      const r = await orig(base + "/api/health", { signal: ctl.signal, cache: "no-store" }); clearTimeout(t);
      if (r.ok && /json/.test(r.headers.get("content-type") || "")) { motorAchado = base; setTimeout(() => { motorAchado = undefined; }, 60000); return base; }
    } catch {}
  }
  motorAchado = null; setTimeout(() => { motorAchado = undefined; }, 15000);
  return null;
}
async function lerPeloMotor(f: File): Promise<string | null> {
  const base = await acharMotor(); if (!base) return null;
  const orig: typeof fetch = (window as any).__skFetchOriginal || fetch;
  try {
    const fd = new FormData(); fd.append("file", f, f.name);
    const r = await orig(base + "/api/extract-text", { method: "POST", body: fd });
    if (!r.ok) return null;
    const j = await r.json().catch(() => ({}));
    const t = String(j.text || "").trim();
    return t.length >= 5 ? t : null;
  } catch { return null; }
}
// lê aqui; se não der, tenta o motor; se nem o motor, devolve o aviso daqui
export async function lerComReserva(f: File): Promise<string> {
  const t0 = await lerComReservaBruto(f);
  // 🧹 PDF já sai limpo página por página; os outros (e o que veio do motor) passam pela peneira aqui
  if (limparLigado() && !/^\[/.test(t0) && !/\.pdf$/i.test(f.name || "")) return limparProcesso(t0).texto;
  return t0;
}
async function lerComReservaBruto(f: File): Promise<string> {
  let t = "";
  try { t = (await extrairArquivo(f)).trim(); } catch (e: any) { t = `[ERRO ao ler ${f.name}: ${e?.message || e}]`; }
  if (!t || PRECISA_MOTOR.test(t)) {
    const m = await lerPeloMotor(f);
    if (m) return m;
    if (!t || /^\[ERRO/.test(t)) t += (t ? "\n" : "") + "[Dica: ligue o motor no Termux ou no PC (npm start) — o app tenta ler por ele sozinho, como 2º caminho.]";
  }
  return t;
}

export async function tentarExtrairLocal(url: string, init?: RequestInit): Promise<Response | null> {
  const caminho = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  const multi = caminho === "/api/upload/extract-text", um = caminho === "/api/extract-text";
  if (!multi && !um) return null;
  const fd = init && init.body instanceof FormData ? (init.body as FormData) : null;
  if (!fd) return resposta({ message: "Nenhum arquivo enviado" }, 400);
  const arqs = [...fd.getAll("files"), ...fd.getAll("file")].filter((x) => x instanceof File) as File[];
  if (!arqs.length) return resposta({ message: "Nenhum arquivo enviado" }, 400);
  try {
    if (um) {
      const t = (await lerComReserva(arqs[0])).trim();
      if (!t || t.length < 5) return resposta({ message: "Não foi possível extrair texto do arquivo." }, 422);
      return resposta({ text: t, chars: t.length, filename: arqs[0].name });
    }
    let junto = "";
    for (const a of arqs) {
      const t = await lerComReserva(a);
      if (t) junto += (junto ? "\n\n---\n\n" : "") + t;
    }
    junto = junto.replace(/\r\n?/g, "\n").replace(/\n{4,}/g, "\n\n\n").trim();
    if (!junto) return resposta({ message: "Não foi possível extrair texto dos arquivos." }, 422);
    return resposta({ text: junto, chars: junto.length });
  } catch (e: any) {
    return resposta({ message: "Erro ao processar arquivo: " + (e?.message || e) }, 500);
  }
}

// 🎙 28/12-I — "mandar áudio" no chat sem servidor: cada arquivo vai para o transcritor que já existe
// dentro do app (plano-b: /api/transcrever → Groq Whisper grátis, ou Gemini, com a SUA chave).
async function paraBase64(f: Blob): Promise<string> {
  return new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => erro(r.error); r.readAsDataURL(f); });
}
export async function tentarTranscreverLocal(url: string, init?: RequestInit): Promise<Response | null> {
  const caminho = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  if (caminho !== "/api/upload/transcribe") return null;
  const fd = init?.body;
  if (!(fd instanceof FormData)) return null;
  const arquivos = fd.getAll("files").filter((x) => x instanceof Blob) as File[];
  const results: { filename: string; text: string; error?: string }[] = [];
  for (const f of arquivos) {
    const nome = (f as any).name || "audio";
    try {
      if (f.size > 25 * 1024 * 1024) throw new Error("arquivo maior que 25 MB — corte em partes");
      const r = await fetch("/api/transcrever", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ audio: await paraBase64(f), mime: f.type || "audio/webm" }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || "não transcreveu (" + r.status + ")");
      results.push({ filename: nome, text: String(j.texto || "") });
    } catch (e: any) { results.push({ filename: nome, text: "", error: e?.message || String(e) }); }
  }
  return new Response(JSON.stringify({ results }), { status: 200, headers: { "Content-Type": "application/json" } });
}

// 🔗 28/12-I — "importar por link" sem servidor. No APK o pedido sai pelo Android (sem bloqueio de site);
// no navegador comum alguns sites bloqueiam — aí aparece o aviso.
export async function tentarImportarUrlLocal(url: string, init?: RequestInit): Promise<Response | null> {
  const caminho = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  if (caminho !== "/api/import/url") return null;
  let alvo = ""; try { alvo = String(JSON.parse(String(init?.body || "{}")).url || ""); } catch {}
  let u: URL; try { u = new URL(alvo); } catch { return resposta({ message: "URL mal formada" }, 400); }
  if (!/^https?:$/.test(u.protocol)) return resposta({ message: "Apenas URLs http/https são permitidas" }, 400);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(u.href, { signal: ctl.signal });
    if (!r.ok) return resposta({ message: `Site retornou erro ${r.status}` }, 502);
    const tipo = r.headers.get("content-type") || "";
    const texto = /pdf/.test(tipo) || /\.pdf$/i.test(u.pathname) ? await lerPdf(await r.arrayBuffer()) : semTags(await r.text());
    if (texto.trim().length < 50) return resposta({ message: "Não foi possível extrair texto desta página" }, 422);
    return resposta({ text: texto.substring(0, 100000), length: texto.length, url: u.href });
  } catch (e: any) {
    if (e?.name === "AbortError") return resposta({ message: "Tempo limite excedido ao acessar o link" }, 504);
    return resposta({ message: "Não consegui abrir o link (o site pode bloquear leitura direta). Abra no navegador, copie o texto e cole aqui." }, 502);
  } finally { clearTimeout(t); }
}

// 📄 28/12-I — "subir modelo Word (.docx)" sem servidor: igual ao servidor — guarda o .docx e o começo do texto
// como cabeçalho, nos seus modelos (no aparelho ou no Neon, pelo plano B).
export async function tentarModeloDocxLocal(url: string, init?: RequestInit): Promise<Response | null> {
  const caminho = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  if (caminho !== "/api/doc-templates/upload-docx") return null;
  const fd = init?.body; if (!(fd instanceof FormData)) return null;
  const f = fd.get("file"); if (!(f instanceof Blob)) return resposta({ message: "Nenhum arquivo enviado" }, 400);
  const nome = (f as File).name || "modelo.docx";
  const buf = await f.arrayBuffer();
  let conteudo = "{{CONTEUDO}}";
  try { const tx = await lerDocx(buf); conteudo = tx.substring(0, 300) + (tx.length > 300 ? "..." : "") + "\n\n{{CONTEUDO}}"; } catch {}
  const novo = { titulo: String(fd.get("titulo") || nome.replace(/\.docx$/i, "")), categoria: String(fd.get("categoria") || "Geral"), conteudo, docxBase64: await paraBase64(f), docxFilename: nome };
  const r = await fetch("/api/doc-templates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(novo) });
  const j = await r.json().catch(() => ({}));
  return resposta(r.ok ? j : { message: "Erro ao importar template Word: " + (j.message || r.status) }, r.ok ? 201 : 500);
}


// 🛟 28/12-S — botão "2º jeito" (ao lado de Arquivo): lê por OUTRO caminho e devolve o texto.
// 1º) o motor ligado no Termux/PC; 2º) outro leitor (PDF 3.11 e Word da internet), carregado à parte.
let _pdfAntigo: any = null;
async function carregarScript(src: string) {
  await new Promise<void>((ok, falha) => { const s = document.createElement("script"); s.src = src; s.onload = () => ok(); s.onerror = () => falha(new Error("Sem internet para baixar o leitor")); document.head.appendChild(s); });
}
async function pdfAntigo(): Promise<any> {
  if (_pdfAntigo) return _pdfAntigo;
  const w: any = window; const antes = w.pdfjsLib;
  try { delete w.pdfjsLib; } catch { w.pdfjsLib = undefined; }
  try { await carregarScript("https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js"); _pdfAntigo = w.pdfjsLib; } finally { w.pdfjsLib = antes; }
  _pdfAntigo.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  return _pdfAntigo;
}
export async function lerSegundoJeito(f: File): Promise<{ texto: string; via: string }> {
  const r = await lerSegundoJeitoBruto(f);
  return limparLigado() && r.texto ? { texto: limparProcesso(r.texto).texto, via: r.via + " + 🧹 limpo" } : r;
}
async function lerSegundoJeitoBruto(f: File): Promise<{ texto: string; via: string }> {
  const m = await lerPeloMotor(f);
  if (m) return { texto: m, via: "motor (Termux/PC)" };
  const n = (f.name || "").toLowerCase();
  if (n.endsWith(".pdf") || f.type === "application/pdf") {
    const pdf = await pdfAntigo();
    const doc = await pdf.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise; let t = "";
    for (let i = 1; i <= doc.numPages; i++) { const c = await (await doc.getPage(i)).getTextContent(); t += c.items.map((x: any) => x.str + (x.hasEOL ? "\n" : " ")).join("") + "\n\n"; }
    return { texto: t.trim(), via: "leitor de PDF reserva" };
  }
  if (n.endsWith(".docx")) {
    const w: any = window;
    if (!w.mammoth) await carregarScript("https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js");
    const r = await w.mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() });
    return { texto: String(r.value || "").trim(), via: "leitor de Word reserva" };
  }
  return { texto: (await extrairArquivo(f)).trim(), via: "leitor do app" };
}
