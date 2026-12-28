/* =========================================================================
   Assistente Jurídico — 15-importar.js
   Lê arquivos: PDF, Word (.docx), TXT, MD, RTF, HTML.
   PDF e Word usam bibliotecas que vêm da internet só na 1ª vez.
   Foto/escaneado (precisa de OCR): use a ferramenta 🧹 Limpador.
   ========================================================================= */
(function (J) {
  'use strict';
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFW = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const MAMMOTH = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js';

  async function pdf(buf, aoProgresso) {
    await J.carregarScript(PDFJS);
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW;
    const doc = await window.pdfjsLib.getDocument({ data: buf }).promise;
    const paginas = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i); const c = await p.getTextContent();
      let linha = '', ultY = null; const linhas = [];
      for (const it of c.items) { const y = it.transform ? Math.round(it.transform[5]) : 0; if (ultY !== null && Math.abs(y - ultY) > 2) { linhas.push(linha); linha = ''; } linha += it.str; ultY = y; }
      if (linha) linhas.push(linha);
      paginas.push(linhas.join('\n'));
      if (aoProgresso) aoProgresso(i, doc.numPages);
    }
    const texto = paginas.join('\n\n');
    if (texto.replace(/\s/g, '').length < 30 * doc.numPages) J.aviso('Este PDF parece ser foto/escaneado (quase sem texto). Use 🧰 Ferramentas → Limpador, que lê foto (OCR).', '', 8000);
    return { texto };
  }
  async function docx(buf) {
    await J.carregarScript(MAMMOTH);
    const html = (await window.mammoth.convertToHtml({ arrayBuffer: buf })).value;
    const texto = (await window.mammoth.extractRawText({ arrayBuffer: buf })).value;
    return { texto, html };
  }
  function rtf(t) {
    return t.replace(/\\par[d]?/g, '\n').replace(/\{\\\*[^{}]*\}/g, '').replace(/\\'([0-9a-f]{2})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\[a-z]+-?\d* ?/gi, '').replace(/[{}]/g, '').trim();
  }
  function htmlParaTexto(h) { const d = new DOMParser().parseFromString(h, 'text/html'); return (d.body.innerText || d.body.textContent || '').trim(); }

  // 🛟 28/12-R — 2º CAMINHO: se ler aqui falhar (foto, PDF escaneado, .doc antigo, sem internet p/ a biblioteca…),
  // pergunta sozinho ao MOTOR do jurídico, se estiver ligado no Termux ou no PC (npm start → porta 8080).
  async function peloMotor(f) {
    const bases = [...new Set([(localStorage.getItem('sk_server_url') || localStorage.getItem('sk_motor_url') || '').replace(/\/$/, ''), 'http://127.0.0.1:8080', 'http://localhost:8080'].filter(Boolean))];
    for (const base of bases) {
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1500);
        const h = await fetch(base + '/api/health', { signal: ctl.signal, cache: 'no-store' }); clearTimeout(t);
        if (!h.ok) continue;
        const fd = new FormData(); fd.append('file', f, f.name);
        const r = await fetch(base + '/api/extract-text', { method: 'POST', body: fd });
        if (!r.ok) continue;
        const j = await r.json(); const tx = String(j.text || '').trim();
        if (tx.length >= 5) return { nome: f.name, texto: tx, viaMotor: true };
      } catch (e) {}
    }
    return null;
  }
  async function lerArquivo(f, aoProgresso) {
    try {
      const r = await lerArquivoAqui(f, aoProgresso);
      if (r && r.texto && r.texto.trim().length >= 5) return r;
      const m = await peloMotor(f); if (m) return m;
      return r;
    } catch (e) {
      const m = await peloMotor(f); if (m) { try { J.aviso && J.aviso('🛟 Lido pelo motor (2º caminho).'); } catch (x) {} return m; }
      throw new Error(e.message + ' — 🛟 2º caminho: ligue o motor no Termux ou no PC (npm start) e tente de novo.');
    }
  }
  async function lerArquivoAqui(f, aoProgresso) {
    const n = f.name.toLowerCase();
    if (/\.pdf$/.test(n)) return Object.assign({ nome: f.name }, await pdf(await f.arrayBuffer(), aoProgresso));
    if (/\.docx$/.test(n)) return Object.assign({ nome: f.name }, await docx(await f.arrayBuffer()));
    if (/\.doc$/.test(n)) throw new Error('Arquivo .doc antigo: abra no Word e salve como .docx (ou PDF).');
    if (/\.rtf$/.test(n)) return { nome: f.name, texto: rtf(await f.text()) };
    if (/\.html?$/.test(n)) { const h = await f.text(); return { nome: f.name, texto: htmlParaTexto(h), html: h }; }
    if (/\.(png|jpe?g|webp|gif|bmp|tiff?)$/.test(n)) throw new Error('Foto: use 🧰 Ferramentas → Limpador (ele lê foto com OCR).');
    // texto de XML/ODT/EPUB com quebra de linha no fim de cada parágrafo/campo (senão as palavras grudam)
    const semTags = (h) => String(h).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<(br|text:line-break)\s*\/?>/gi, '\n').replace(/<\/[^>]+>/g, '\n').replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
      .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    // 📥 28/12-Q: qualquer formato — ODT e EPUB (são zip por dentro), XML, e o resto como texto
    if (/\.(odt|epub)$/.test(n)) {
      if (!window.JSZip) throw new Error('Leitor de ODT/EPUB não carregou. Abra de novo.');
      const z = await window.JSZip.loadAsync(await f.arrayBuffer());
      if (/\.odt$/.test(n)) {
        const x = await (z.file('content.xml') ? z.file('content.xml').async('string') : '');
        return { nome: f.name, texto: semTags(x.replace(/<text:tab\s*\/>/g, ' ')) };
      }
      const nomes = Object.keys(z.files).filter((k) => /\.x?html?$/i.test(k)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      const partes = []; for (const k of nomes) partes.push(semTags(await z.file(k).async('string')));
      return { nome: f.name, texto: partes.filter(Boolean).join('\n\n') };
    }
    if (/\.xml$/.test(n)) return { nome: f.name, texto: semTags((await f.text()).replace(/<\?xml[^>]*>/, '')) };
    return { nome: f.name, texto: await f.text() };
  }
  // abre a janela de escolher arquivo e devolve o que leu
  function escolher(aceita, multiplo) {
    return new Promise((ok) => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = aceita || '.pdf,.docx,.odt,.epub,.txt,.md,.rtf,.html,.htm,.xml,.json,.csv,.log,.tsx,.ts,.jsx,.js,.yaml,.yml,text/*'; i.multiple = !!multiplo;
      i.onchange = () => ok(Array.from(i.files || [])); i.click();
    });
  }
  J.importar = { lerArquivo, escolher, htmlParaTexto };
})(window.J);
