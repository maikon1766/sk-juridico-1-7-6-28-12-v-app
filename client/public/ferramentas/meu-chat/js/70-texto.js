/* Meu Chat — 70-texto.js: mostra a resposta da IA bonitinha (negrito, listas, links, blocos de código
   com 📋 copiar, ⤓ baixar e 👁 ver funcionando). */
(function (MC) {
  'use strict';
  const E = MC.esc;
  function inline(t) {
    return E(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  }
  const EXT = { yaml: 'yml', powershell: 'ps1', cmd: 'bat', txt: 'txt', html: 'html', htm: 'html', tsx: 'tsx', jsx: 'jsx', js: 'js', javascript: 'js', ts: 'ts', typescript: 'ts', css: 'css', python: 'py', py: 'py', json: 'json', md: 'md', sh: 'sh', bash: 'sh', sql: 'sql' };
  // 26/12: reconhece a linguagem de QUALQUER jeito que a IA escrever, e adivinha pelo código quando vier vazio
  const ALIAS = { typescript: 'ts', javascript: 'js', node: 'js', mjs: 'js', cjs: 'js', py: 'python', python3: 'python', markdown: 'md', mdx: 'md', shell: 'bash', sh: 'bash', zsh: 'bash', console: 'bash', terminal: 'bash', termux: 'bash', htm: 'html', xhtml: 'html', yml: 'yaml', react: 'jsx', ps1: 'powershell', bat: 'cmd', jsonc: 'json', json5: 'json', text: 'txt', plaintext: 'txt' };
  function adivinhar(c) {
    const t = String(c || '').trim();
    if (/^<!doctype|^<html|<body[\s>]/i.test(t)) return 'html';
    if (/^[\[{][\s\S]*[\]}]$/.test(t)) { try { JSON.parse(t); return 'json'; } catch (e) {} }
    if (/(^|\n)\s*(import\s+React|export\s+default\s+function|const\s+\w+\s*=\s*\([^)]*\)\s*=>)[\s\S]*return\s*\(?\s*</.test(t)) return /:\s*(string|number|boolean|React\.)|interface\s+\w+|<\w+>\(/.test(t) ? 'tsx' : 'jsx';
    if (/(^|\n)\s*(def\s+\w+\(|import\s+\w+(\s*,\s*\w+)*\s*$|from\s+\w+(\.\w+)*\s+import\s|print\()/m.test(t)) return 'python';
    if (/(^|\n)\s*(\$\s*)?(npm|npx|node|pkg|apt|git|cd|ls|python3?|pip3?|termux-|curl|wget|ollama|ttyd|mkdir|chmod)\b/.test(t) && t.split('\n').length <= 40) return 'bash';
    if (/(^|\n)#{1,6}\s|\n\s*[-*]\s+\S[\s\S]*\n\s*[-*]\s+\S/.test(t) && !/[{};]\s*$/m.test(t)) return 'md';
    if (/^[.#]?[\w-]+\s*\{[\s\S]*:[\s\S]*\}/.test(t) && !/function|=>/.test(t)) return 'css';
    if (/\b(function|const|let|var|=>|document\.|console\.)/.test(t)) return /:\s*(string|number|boolean)\b|interface\s/.test(t) ? 'ts' : 'js';
    return '';
  }
  function linguagem(info, c) {
    let raw = String(info || '').trim(), nome = '';
    const arq = raw.match(/([\w.\-\/]+\.([a-z0-9]{1,6}))/i); if (arq) { nome = arq[1].split('/').pop(); }
    let l = raw.split(/[\s:{]/)[0].toLowerCase();
    if (/\./.test(l)) l = l.split('.').pop();
    l = ALIAS[l] || l;
    if (!l || l === 'txt' || l === 'código' || l === 'codigo') { const g = adivinhar(c); if (g) l = g; }
    if (!l && arq) l = ALIAS[arq[2].toLowerCase()] || arq[2].toLowerCase();
    return { l, nome };
  }
  // 26/12: lê os blocos linha por linha — entende bloco DENTRO de bloco (um .md com ```bash dentro)
  function separarBlocos(md, blocos) {
    const L = md.split('\n'), out = [];
    for (let i = 0; i < L.length; i++) {
      const a = L[i].match(/^\s*(`{3,}|~{3,})(.*)$/);
      if (!a) { out.push(L[i]); continue; }
      const cerca = a[1], ch = cerca[0], info = a[2].trim(), corpo = [];
      const ehMD = /^(md|markdown|mdx)\b/i.test(info);
      let fundo = 0, j = i + 1, fechou = false;
      for (; j < L.length; j++) {
        const f = L[j].match(/^\s*(`{3,}|~{3,})(.*)$/);
        if (f && f[1][0] === ch && f[1].length >= cerca.length) {
          if (f[2].trim()) { if (ehMD) fundo++; corpo.push(L[j]); continue; }   // abre outro bloco lá dentro
          if (fundo > 0) { fundo--; corpo.push(L[j]); continue; }             // fecha o de dentro
          fechou = true; break;                                                 // fecha este
        }
        corpo.push(L[j]);
      }
      const c = corpo.join('\n'), g = linguagem(info, c);
      blocos.push({ l: g.l, nome: g.nome, c });
      out.push('', '\u0000' + (blocos.length - 1) + '\u0000', '');
      i = fechou ? j : L.length;
    }
    return out.join('\n');
  }
  function render(md) {
    const blocos = [];
    md = separarBlocos(String(md || '').replace(/\r\n?/g, '\n'), blocos);
    const out = []; const linhas = md.split('\n'); let i = 0;
    while (i < linhas.length) {
      const l = linhas[i];
      const b = /^\u0000(\d+)\u0000$/.exec(l.trim());
      if (b) { const x = blocos[+b[1]]; const prev = MC.previa.tipoDe(x.l, x.c);
        out.push('<div class="codigo" data-b="' + b[1] + '" data-lang="' + E(x.l) + '"><div class="cab-cod"><b>' + E(x.l || 'código') + '</b>' + (x.nome ? ' <small>' + E(x.nome) + '</small>' : '') + ' · ' + x.c.split('\n').length + ' linhas<span style="flex:1"></span>' +
          (prev ? '<button class="bt peq primario" data-acao="ver">👁 Ver funcionando</button>' : '<button class="bt peq primario" data-acao="abrir" title="Abre o arquivo inteiro (o .md formatado, com ▶ nos comandos)">📖 Abrir</button>') + (MC.testar && MC.testar.podeTestar(x.l) ? '<button class="bt peq primario" data-acao="testar" title="Roda numa caixa fechada e mostra o resultado">🧪 Testar</button>' : '') + '<button class="bt peq" data-acao="play" title="Abrir no 🧪 Playground (igual ao da Replit)">🧪</button><button class="bt peq" data-acao="copiar">📋 Copiar</button><button class="bt peq" data-acao="guardar" title="Guardar em 🧪 Meus códigos (vai para a nuvem)">💾</button>' + (MC.mesa && MC.mesa.ligada() ? '<button class="bt peq" data-acao="mesa" title="Abre na mesa do lado (playground)">➡ Mesa</button>' : '') + '<button class="bt peq" data-acao="baixar">⤓</button></div><pre>' + E(x.c) + '</pre></div>'); i++; continue; }
      if (/^#{1,6}\s/.test(l)) { const n = Math.min(3, l.match(/^#+/)[0].length); out.push('<h' + n + '>' + inline(l.replace(/^#+\s*/, '')) + '</h' + n + '>'); i++; continue; }
      if (/^\s*([-*•]|\d+[.)])\s+/.test(l)) {
        const ord = /^\s*\d/.test(l), itens = [];
        while (i < linhas.length && /^\s*([-*•]|\d+[.)])\s+/.test(linhas[i])) itens.push('<li>' + inline(linhas[i++].replace(/^\s*([-*•]|\d+[.)])\s+/, '')) + '</li>');
        out.push((ord ? '<ol>' : '<ul>') + itens.join('') + (ord ? '</ol>' : '</ul>')); continue;
      }
      if (!l.trim()) { i++; continue; }
      const par = []; while (i < linhas.length && linhas[i].trim() && !/^#{1,6}\s|^\s*([-*•]|\d+[.)])\s+|^\u0000/.test(linhas[i])) par.push(inline(linhas[i++]));
      out.push('<p>' + par.join('<br>') + '</p>');
    }
    return { html: out.join(''), blocos };
  }
  function ligar(el, blocos) {
    el.addEventListener('click', (e) => {
      const bt = e.target.closest('[data-acao]'); if (!bt) return; const cx = bt.closest('[data-b]'); if (!cx) return;
      const x = blocos[+cx.dataset.b]; const a = bt.dataset.acao;
      if (a === 'copiar') MC.copiar(x.c);
      if (a === 'baixar') { const nm = x.nome || ('codigo.' + (EXT[x.l] || x.l || 'txt')); MC.baixar(nm, x.c); MC.aviso('⤓ ' + nm, 'ok'); }
      if (a === 'play' && MC.codigos) MC.codigos.playground({ nome: x.nome || ('codigo.' + (EXT[x.l] || x.l || 'txt')), lang: x.l, codigo: x.c });
      if (a === 'ver') MC.previa.abrir(x.l, x.c);
      if (a === 'abrir' && MC.verArquivo) MC.verArquivo(x.nome || ('codigo.' + (EXT[x.l] || x.l || 'txt')), x.c);
      if (a === 'guardar' && MC.codigos) MC.codigos.guardar(x.l, x.c);
      if (a === 'testar' && MC.testar) MC.testar.testar(x.l, x.c);
      if (a === 'mesa' && MC.mesa) MC.mesa.receber(x.l, x.c);
    });
  }
  MC.texto = { render, ligar };
})(window.MC);
