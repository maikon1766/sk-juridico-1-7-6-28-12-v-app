// 🧹 28/12-T — a PENEIRA do Limpador de Processos, embutida no importador (sem abrir outra tela).
// Regras COPIADAS do limpador.html (mesmas expressões). Tira: assinatura eletrônica, avisos da Lei 11.419/ICP-Brasil,
// código verificador, rodapé do PJe ("Num. 123 - Pág. 1"), links de sistemas, números de página soltos, hash/certificado,
// e as linhas que se repetem no topo/rodapé de muitas páginas. NÃO tira: protocolo/juntada e certidões (podem importar).
// @ts-nocheck
const L = (re) => new RegExp('^.*(?:' + re + ').*$', 'gim');
const REGRAS = [
  { id: 'assin', nome: 'Assinatura eletrônica ("Assinado eletronicamente por…")', re: L('assinado (?:eletronicamente|digitalmente) por|assinatura eletr[ôo]nica|documento assinado (?:eletronicamente|digitalmente)|signat[áa]rio\\(?s?\\)?\\s*:|data da assinatura'), on: true },
  { id: 'lei', nome: 'Avisos da Lei 11.419 / MP 2.200-2 / ICP-Brasil', re: L('lei\\s*(?:n[ºo°.]*\\s*)?11\\.?419|mp\\s*(?:n[ºo°.]*\\s*)?2\\.?200-2|medida provis[óo]ria\\s*(?:n[ºo°.]*\\s*)?2\\.?200|icp-?brasil|infraestrutura de chaves'), on: true },
  { id: 'verif', nome: 'Código verificador e "para conferir o original"', re: L('c[óo]digo (?:verificador|de verifica[çc][ãa]o|crc|de autenticidade)|para conferir o original|confer[êe]ncia (?:do documento|da autenticidade)|verificar a autenticidade|validar este documento|autenticidade deste documento|informe o (?:c[óo]digo|processo)'), on: true },
  { id: 'num', nome: 'Rodapé do PJe ("Num. 123 - Pág. 1", "Número do documento")', re: L('num\\.\\s*\\d+\\s*-\\s*p[áa]g\\.?\\s*\\d+|n[úu]mero do documento\\s*:|id\\.?\\s*:?\\s*\\d{6,}\\s*-\\s*p[áa]g|este documento foi gerado pelo usu[áa]rio|documento id\\s*\\d+'), on: true },
  { id: 'url', nome: 'Links de sistemas (PJe, eproc, e-SAJ, Projudi…)', re: /^.*https?:\/\/\S*(?:pje|eproc|esaj|e-saj|projudi|jus\.br|tjmg|trf\d|tst|stj|stf|seam|consulta|validar)\S*.*$/gim, on: true },
  { id: 'pagn', nome: 'Números de página e folha soltos ("fls. 12", "Página 3 de 40")', re: /^\s*(?:(?:fls?\.?|folhas?|p[áa]g(?:ina)?\.?)\s*\d+(?:\s*(?:de|\/)\s*\d+)?|\d{1,5}\s*(?:\/|de)\s*\d{1,5}|\d{1,5})\s*$/gim, on: true },
  { id: 'cert', nome: 'Certificado digital, hash e blocos de código', re: /-{5}BEGIN [A-Z0-9 ]+-{5}[\s\S]*?-{5}END [A-Z0-9 ]+-----|^.*\b(?:hash|sha-?(?:1|256|512)|md5)\b\s*[:=].*$|[A-Za-z0-9+\/]{60,}={0,2}|\b[0-9a-f]{32,}\b/gim, on: true },
  { id: 'protoc', nome: 'Carimbo de protocolo e juntada automática', re: L('protocolad[oa] em\\s*\\d|juntad[oa] (?:em|aos autos em)\\s*\\d|documento juntado|recebid[oa] em\\s*\\d{2}\\/\\d{2}\\/\\d{4}\\s*\\d{2}:\\d{2}'), on: false },
  { id: 'certid', nome: 'Certidões automáticas de prazo e publicação (cuidado: podem importar)', re: L('certifico (?:que|para os devidos fins) (?:decorreu|transcorreu|expirou)|decurso de prazo|certid[ãa]o de publica[çc][ãa]o|disponibilizad[oa] no di[áa]rio|considera-se publicad'), on: false },
];

const normLinha = (l) => l.trim().toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ');
function desembolar(s) {
  return s.split('\n').map((l) => { if (l.length <= 400) return l;
    return l.replace(/\s+(?=(?:Num\.\s*\d|Assinado (?:eletronicamente|digitalmente)|Documento assinado|https?:\/\/|Este documento foi|Para conferir|P[áa]g(?:ina)?\.?\s*\d+\s*(?:de|\/)\s*\d+))/gi, '\n').replace(/([.!?;])\s+(?=[A-ZÀ-Ú0-9"“(])/g, '$1\n'); }).join('\n');
}
// linhas que aparecem no topo/rodapé de MUITAS páginas (cabeçalho do tribunal, nome do processo…)
function acharRepetidas(paginas) {
  // 28/12-T: cabeçalho/rodapé de verdade fica SEMPRE NO MESMO LUGAR da página (1ª linha, 2ª, última…).
  // Conta a linha junto com a posição dela; frase de conteúdo que muda de lugar nunca é tirada.
  const conta = new Map(); let comTexto = 0;
  paginas.forEach((p) => {
    if (p.trim().length < 20) return; comTexto++;
    const ls2 = p.split('\n').filter((l) => l.trim()), vistas = new Set();
    const pos = ls2.length <= 11 ? [0, 1, -2, -1] : [0, 1, 2, 3, 4, -6, -5, -4, -3, -2, -1];
    pos.forEach((k) => { const l = ls2[k < 0 ? ls2.length + k : k]; if (l == null) return; const n = normLinha(l);
      if (n.length < 3 || n.length > 90) return; const chave = k + '|' + n; if (vistas.has(chave)) return; vistas.add(chave); conta.set(chave, (conta.get(chave) || 0) + 1); });
  });
  const minimo = Math.max(5, Math.ceil(comTexto * 0.5)); // em METADE das páginas ou mais, no mesmo lugar
  const fora = new Set();
  for (const [chave, c] of conta) { const n = chave.slice(chave.indexOf('|') + 1); if (c >= minimo && /[a-zà-ú]{3}/.test(n) && !/r\$|\bvalor\b|sal[áa]rio|remunera/.test(n)) fora.add(chave); }
  return fora;
}
const LIM = 320; // linha maior que isso: tira só o pedaço que bateu (nunca o parágrafo inteiro)
function limparPagina(t, rep, contagem) {
  let s = desembolar(String(t).replace(/\r/g, ''));
  if (rep.size) {
    const ln = s.split('\n'), idx = []; ln.forEach((l, i) => { if (l.trim()) idx.push(i); });
    const pos = idx.length <= 11 ? [0, 1, -2, -1] : [0, 1, 2, 3, 4, -6, -5, -4, -3, -2, -1];
    const tirar = new Set();
    pos.forEach((k) => { const i = idx[k < 0 ? idx.length + k : k]; if (i == null) return; if (rep.has(k + '|' + normLinha(ln[i]))) tirar.add(i); });
    if (tirar.size) { contagem.repetidas = (contagem.repetidas || 0) + tirar.size; s = ln.filter((l, i) => !tirar.has(i)).join('\n'); }
  }
  for (const r of REGRAS.filter((x) => x.on)) {
    r.re.lastIndex = 0;
    s = s.replace(r.re, (m) => {
      if (m.length > LIM) {
        const sem = r.re.source.replace(/^\^(?:\.\*|\\s\*)/, '').replace(/\.\*\$$/, '');
        if (sem === r.re.source) { contagem.protegido = (contagem.protegido || 0) + 1; return m; }
        let achou = 0; const fora = m.replace(new RegExp('(?:' + sem + ')[^.\\n]{0,120}', 'gi'), () => { achou++; return ''; });
        if (achou) contagem[r.id] = (contagem[r.id] || 0) + achou; else contagem.protegido = (contagem.protegido || 0) + 1;
        return achou ? fora : m;
      }
      contagem[r.id] = (contagem[r.id] || 0) + 1; return '';
    });
  }
  s = s.replace(/(\p{L})-\n\s*(\p{Ll})/gu, '$1$2');
  s = s.replace(/([^\n.!?:;])\n(?=\s*[a-zà-ú(])/g, '$1 ');
  return s.split('\n').map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
export function limparLigado(): boolean { try { return localStorage.getItem('sk_limpar_importacao') !== '0'; } catch { return true; } }
export function trocarLimpar(v: boolean) { try { localStorage.setItem('sk_limpar_importacao', v ? '1' : '0'); } catch {} }
/** limpa uma lista de páginas (PDF) ou um texto só; devolve o texto limpo e quantas letras tirou */
export function limparProcesso(paginasOuTexto: string[] | string): { texto: string; tirou: number } {
  const paginas = Array.isArray(paginasOuTexto) ? paginasOuTexto : [String(paginasOuTexto)];
  const rep = paginas.length >= 5 ? acharRepetidas(paginas) : new Set();
  const contagem = {}; const antes = paginas.reduce((a, p) => a + p.length, 0);
  const limpo = paginas.map((p) => limparPagina(p, rep, contagem)).filter((p) => p.trim()).join('\n\n');
  return { texto: limpo, tirou: Math.max(0, antes - limpo.length) };
}
