// 📄 28/12 — WORD SEM SERVIDOR (APK e "abre pelo index").
// No APK o botão Word chamava o servidor (/api/export/word-with-template e /api/export/word), que não existe lá:
// "dizia que baixava e não baixava". Aqui o Word é montado DENTRO do app, com o MESMO código do servidor
// (copiado de server/routes/extra.ts: parseInlineRuns, htmlToDocxParagraphs, substituiVariaveis) — mesma fonte,
// margens (3/2/2/3 cm), recuo de 4 cm, espaçamento 1,5, citações recuadas. O modelo (cabeçalho) vem dos seus
// modelos salvos no aparelho, quando houver.
// @ts-nocheck
import { Document, Paragraph, TextRun, Packer, AlignmentType, HeadingLevel } from "docx";

async function templateLocal(id: any) {
  try { const r = await fetch("/api/doc-templates"); const l = await r.json(); return (Array.isArray(l) ? l : []).find((t: any) => String(t.id) === String(id)) || null; } catch { return null; }
}

function parseInlineRuns(line: string, defaultBold = false): TextRun[] {
  const runs: TextRun[] = [];
  const regex = /\*\*(.+?)\*\*|__(.+?)__|_(.+?)_|\*(.+?)\*/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      runs.push(new TextRun({ text: line.slice(lastIndex, match.index), size: 24, font: "Times New Roman", bold: defaultBold }));
    }
    const boldText = match[1] || match[2];
    const italicText = match[3] || match[4];
    if (boldText) runs.push(new TextRun({ text: boldText, bold: true, size: 24, font: "Times New Roman" }));
    else if (italicText) runs.push(new TextRun({ text: italicText, italics: true, size: 24, font: "Times New Roman", bold: defaultBold }));
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < line.length) runs.push(new TextRun({ text: line.slice(lastIndex), size: 24, font: "Times New Roman", bold: defaultBold }));
  if (runs.length === 0) runs.push(new TextRun({ text: line, size: 24, font: "Times New Roman", bold: defaultBold }));
  return runs;
}

function htmlToDocxParagraphs(html: string): Paragraph[] {
  const { JSDOM } = (() => {
    try { return require("jsdom"); } catch { return { JSDOM: null }; }
  })();

  const paragraphs: Paragraph[] = [];

  // Pré-processa HTML para extrair parágrafos estruturados
  const rawText = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ").replace(/&#[0-9]+;/g, " ")
    .replace(/\r\n/g, "\n").replace(/\r/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n");

  const lines = rawText.split("\n");

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      paragraphs.push(new Paragraph({ children: [], spacing: { after: 120 } }));
      continue;
    }

    // Detecta títulos (caixa alta, curtos, sem números no início)
    const isTituloAbnt = trimmed === trimmed.toUpperCase()
      && trimmed.length > 3
      && trimmed.length < 150
      && !/^\d/.test(trimmed)
      && !trimmed.includes("http")
      && /[A-ZÁÉÍÓÚÃÕÂÊÔÇ]/.test(trimmed);

    // Detecta endereçamento (EXMO., EXCELENTÍSSIMO)
    const isEndereco = /^(EXMO|EXCELENTÍSSIMO|MERITÍSSIMO|ILUSTRÍSSIMO|SENHOR|SENHORA)\b/i.test(trimmed);

    // Detecta data/local (linha que começa com cidade ou data)
    const isDataLocal = /^\w+[\w\s]+,\s+\d{1,2}\s+de\s+\w+\s+de\s+\d{4}/i.test(trimmed)
      || /^\d{1,2}\/\d{1,2}\/\d{4}/.test(trimmed);

    // Detecta "Nestes termos" / "Pede deferimento"
    const isFecho = /^(nestes termos|pede deferimento|respeitosamente|atenciosamente|e.r.d.|termos em que)/i.test(trimmed);

    // Detecta citação longa (recuo especial)
    const isCitacao = /^[""]/.test(trimmed) || trimmed.length < 100 && trimmed.startsWith("EMENTA:");

    if (isTituloAbnt || isEndereco) {
      paragraphs.push(new Paragraph({
        children: parseInlineRuns(trimmed, true),
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 280, after: 140, line: 360 },
        indent: { firstLine: 0 },
      }));
    } else if (isDataLocal) {
      paragraphs.push(new Paragraph({
        children: [new TextRun({ text: trimmed, size: 24, font: "Times New Roman" })],
        alignment: AlignmentType.RIGHT,
        spacing: { before: 360, after: 360, line: 360 },
        indent: { firstLine: 0 },
      }));
    } else if (isFecho) {
      paragraphs.push(new Paragraph({
        children: [new TextRun({ text: trimmed, size: 24, font: "Times New Roman" })],
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 280, after: 140, line: 360 },
        indent: { firstLine: 0 },
      }));
    } else if (isCitacao) {
      paragraphs.push(new Paragraph({
        children: [new TextRun({ text: trimmed, size: 20, font: "Times New Roman", italics: true })],
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 120, after: 120, line: 240 },
        indent: { left: 2268, firstLine: 0 },
      }));
    } else {
      // Parágrafo normal ABNT: justificado, recuo 4cm (2268 twips)
      paragraphs.push(new Paragraph({
        children: parseInlineRuns(trimmed),
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 0, line: 360 },
        indent: { firstLine: 2268 },
      }));
    }
  }

  return paragraphs;
}

function substituiVariaveis(texto: string, vars: Record<string, string> = {}): string {
  if (!texto) return texto;
  const hoje = new Date();
  const meses = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const pad = (n: number) => String(n).padStart(2, "0");
  const dataHoje = `${pad(hoje.getDate())}/${pad(hoje.getMonth() + 1)}/${hoje.getFullYear()}`;
  const dataExtenso = `${hoje.getDate()} de ${meses[hoje.getMonth()]} de ${hoje.getFullYear()}`;

  const defaults: Record<string, string> = {
    DATA_HOJE: dataHoje,
    DATA_EXTENSO: dataExtenso,
    ANO: String(hoje.getFullYear()),
    MES: meses[hoje.getMonth()],
    MES_NUM: pad(hoje.getMonth() + 1),
    DIA: pad(hoje.getDate()),
  };

  // Merge: vars do request têm prioridade, defaults preenchem o restante
  const allVars = { ...defaults, ...vars };

  return texto.replace(/\{\{([A-Z_][A-Z0-9_]*)\}\}/g, (_match, key) => {
    return allVars[key] ?? _match; // mantém {{VAR}} se não encontrado
  });
}

export async function wordSimples(body: any): Promise<Blob> {
    const { text, title } = body;
    if (!text) throw new Error("Texto é obrigatório");

    const paragraphs = text.split(/\n\n+/).filter((p: string) => p.trim());
    const docChildren: Paragraph[] = [];

    if (title) {
      docChildren.push(new Paragraph({
        children: [new TextRun({ text: title, bold: true, size: 28, font: "Times New Roman" })],
        alignment: AlignmentType.CENTER, spacing: { after: 400 },
      }));
    }

    for (const para of paragraphs) {
      const lines = para.split("\n");
      for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (!trimmed) continue;

        const isAllCaps = trimmed === trimmed.toUpperCase() && trimmed.length < 120 && trimmed.length > 3 && !/^\d/.test(trimmed) && !trimmed.includes("http");
        if (isAllCaps) {
          docChildren.push(new Paragraph({ children: [new TextRun({ text: trimmed.replace(/\*\*/g, ""), bold: true, size: 24, font: "Times New Roman" })], spacing: { before: 360, after: 200 }, alignment: AlignmentType.JUSTIFIED }));
          continue;
        }

        const bulletMatch = trimmed.match(/^[-*+]\s+(.+)$/);
        if (bulletMatch) {
          docChildren.push(new Paragraph({ children: parseInlineRuns(bulletMatch[1]), spacing: { after: 80 }, indent: { left: 720, hanging: 360 }, bullet: { level: 0 } }));
          continue;
        }

        docChildren.push(new Paragraph({ children: parseInlineRuns(trimmed), spacing: { after: 200, line: 360 }, alignment: AlignmentType.JUSTIFIED, indent: { firstLine: 2268 } }));
      }
      docChildren.push(new Paragraph({ children: [], spacing: { after: 120 } }));
    }

    const doc = new Document({
      sections: [{ properties: { page: { margin: { top: 1701, right: 1134, bottom: 1134, left: 1701 } } }, children: docChildren }],
    });
    const blob = await Packer.toBlob(doc);
    return blob;
  }

export async function wordComModelo(body: any): Promise<Blob> {
    const { text, title, html, templateId, filename, vars } = body;
    if (!text && !html) throw new Error("Texto é obrigatório");

    
    const docChildren: Paragraph[] = [];

    // ── Cabeçalho do template (se selecionado) ────────────────────────────────
    if (templateId) {
      try {
        const template = await templateLocal(templateId);
        if (template?.conteudo) {
          // Substitui variáveis no template header
          const templateComVars = substituiVariaveis(template.conteudo, vars || {});
          const headerText = templateComVars
            .replace(/\{\{CONTEUDO\}\}/gi, "")
            .replace(/\{\{.*?\}\}/gi, "")
            .trim();

          if (headerText) {
            const headerLines = headerText.split("\n").filter((l: string) => l.trim());
            for (const line of headerLines.slice(0, 20)) {
              const trimmed = line.trim();
              if (!trimmed) continue;
              const isUpper = trimmed === trimmed.toUpperCase() && trimmed.length > 3;
              docChildren.push(new Paragraph({
                children: [new TextRun({ text: trimmed, bold: isUpper, size: 24, font: "Times New Roman" })],
                alignment: isUpper ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
                spacing: { after: 120, line: 360 },
                indent: { firstLine: 0 },
              }));
            }
            // Separador visual
            docChildren.push(new Paragraph({ children: [], spacing: { after: 360 } }));
          }
        }
      } catch {}
    }

    // ── Título do documento ───────────────────────────────────────────────────
    if (title) {
      docChildren.push(new Paragraph({
        children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 26, font: "Times New Roman" })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 400, line: 360 },
        indent: { firstLine: 0 },
      }));
    }

    // ── Conteúdo principal ────────────────────────────────────────────────────
    const inputHtml = html || (text ? text.replace(/\n/g, "<br>") : "");
    const contentParagraphs = htmlToDocxParagraphs(inputHtml);
    docChildren.push(...contentParagraphs);

    const doc = new Document({
      styles: {
        default: {
          document: {
            run: { font: "Times New Roman", size: 24 },
            paragraph: { spacing: { line: 360 }, alignment: AlignmentType.JUSTIFIED },
          },
        },
      },
      sections: [{
        properties: {
          page: {
            margin: {
              top: 1701,    // 3cm
              right: 1134,  // 2cm
              bottom: 1134, // 2cm
              left: 1701,   // 3cm
            },
          },
        },
        children: docChildren,
      }],
    });

    const blob = await Packer.toBlob(doc);
    const safeName = (filename || title || "documento").replace(/[^a-zA-Z0-9\s\-_çãõáéíóúàêôü]/gi, "").trim() || "documento";
    return blob;
  }

function erro(msg: string, st = 500) { return new Response(JSON.stringify({ message: msg }), { status: st, headers: { "Content-Type": "application/json" } }); }

// devolve uma Response se for pedido de Word; senão null
export async function tentarWordLocal(url: string, init?: RequestInit): Promise<Response | null> {
  const caminho = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  if (caminho !== "/api/export/word" && caminho !== "/api/export/word-with-template") return null;
  let body: any = {}; try { body = JSON.parse(String(init?.body || "{}")); } catch {}
  try {
    const blob = caminho === "/api/export/word" ? await wordSimples(body) : await wordComModelo(body);
    return new Response(blob, { status: 200, headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document" } });
  } catch (e: any) { return erro("Erro ao exportar Word: " + (e?.message || e), /obrigat/.test(String(e?.message)) ? 400 : 500); }
}
