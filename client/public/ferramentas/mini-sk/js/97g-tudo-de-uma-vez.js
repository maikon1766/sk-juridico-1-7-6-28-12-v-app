/* =========================================================================
   Mini SK — 97g-tudo-de-uma-vez.js (26/12) · no topo do painel 🧩 Modularizar
   🎯 ESCOLHER O PROJETO: o Modularizar trabalhava só no projeto aberto ("só muda o local").
      Agora você escolhe QUALQUER projeto da lista (e na lista de 📁 Projetos cada um tem 🧩).
   🧩 TRANSFORMAR TUDO (num projeto NOVO ao lado — o original nunca muda):
      1. cada HTML: os <style> e <script> de dentro vão para css/ e js/, na MESMA ordem;
      2. as páginas soltas que abrem numa janelinha (navegador, ferramentas, iframe, window.open)
         vão para DENTRO do JS (js/paginas-embutidas.js) — igual ao montar.py — e abrem de lá;
      3. relatório do que mudou e do que não deu.
   🧹 LIMPAR A VERSÃO MODULAR: acha o que sobrou (cópias, -UNICO, repetidos, vazios, lixo,
      travas de tela que congelam o celular) e só MOVE para _lixo/ — nada é apagado.
   ========================================================================= */
(function (SK) {
  'use strict';
  const fs = () => SK.fs;
  const E = (s) => SK.esc(String(s == null ? '' : s));
  const dirDe = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
  const base = (p) => p.split('/').pop().replace(/\.html?$/i, '');
  const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'pagina';
  function normalizar(p) { const o = []; for (const s of String(p).split('/')) { if (!s || s === '.') continue; if (s === '..') o.pop(); else o.push(s); } return o.join('/'); }
  const juntar = (dir, rel) => normalizar((dir ? dir + '/' : '') + rel);
  const externo = (u) => !u || /^(?:[a-z][\w+.-]*:|\/\/|#|data:|blob:|javascript:)/i.test(String(u).trim());
  function relativo(deDir, para) { const a = deDir ? deDir.split('/') : [], b = para.split('/'); let i = 0; while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++; return '../'.repeat(a.length - i) + b.slice(i).join('/'); }
  const HTML = (p) => /\.html?$/i.test(p) && !/(^|\/)(node_modules|dist|_lixo|\.git)\//.test(p);
  let alvo = null; // nome do projeto escolhido

  // ---------- travas que congelam o celular (saem na transformação e na limpeza) ----------
  function tirarTravas(t) {
    let n = 0;
    if (!/id="tela-firme-guarda"/.test(t)) t = t.replace(/<style id="tela-firme">[\s\S]*?<\/style>/gi, () => { n++; return ''; }); // a do Caça-Bug (com guarda) fica
    t = t.replace(/<script[^>]*id="sem-cache"[^>]*>[\s\S]*?<\/script>/gi, () => { n++; return ''; });
    return { t, n };
  }

  // ---------- 1. HTML → HTML + css/ + js/ (na mesma ordem) ----------
  function separar(arqs, p, rel) {
    let t = arqs[p].text; const d = dirDe(p), b = slug(base(p)); let ncss = 0, njs = 0;
    t = t.replace(/<style([^>]*)>([\s\S]*?)<\/style>/gi, (m, at, css) => {
      if (!css.trim() || /media=["']print/i.test(at)) return m;
      const caminho = juntar(d, 'css/' + b + (ncss ? '-' + (ncss + 1) : '') + '.css'); ncss++;
      arqs[caminho] = { text: css.trim() + '\n' }; rel.novos.push(caminho);
      return '<link rel="stylesheet" href="' + relativo(d, caminho) + '">';
    });
    t = t.replace(/<script([^>]*)>([\s\S]*?)<\/script>/gi, (m, at, js) => {
      if (/\bsrc\s*=/i.test(at) || !js.trim() || js.trim().length < 400) return m;      // pequeno fica onde está
      const tipo = (/type\s*=\s*["']([^"']+)/i.exec(at) || [])[1] || '';
      if (tipo && !/^(text\/javascript|module|application\/javascript)$/i.test(tipo)) return m; // json, template… ficam
      const caminho = juntar(d, 'js/' + b + (njs ? '-' + (njs + 1) : '') + '.js'); njs++;
      arqs[caminho] = { text: js.replace(/^\n+/, '') + '\n' }; rel.novos.push(caminho);
      return '<script' + at.replace(/\s+$/, '') + ' src="' + relativo(d, caminho) + '"></script>';
    });
    arqs[p] = { text: t };
    if (ncss || njs) rel.separados.push(p + ' → ' + ncss + ' css, ' + njs + ' js');
  }

  // ---------- página inteira num texto só (para guardar dentro do JS) ----------
  function inline(arqs, p) {
    const d = dirDe(p); let t = arqs[p].text;
    const ler = (u) => { if (externo(u)) return null; const c = juntar(d, u.split(/[?#]/)[0]); return arqs[c] && arqs[c].text != null ? arqs[c].text : null; };
    t = t.replace(/<link\b[^>]*>/gi, (m) => { if (!/stylesheet/i.test(m)) return m; const h = (/href\s*=\s*["']([^"']+)/i.exec(m) || [])[1]; const c = h && ler(h); return c != null ? '<style>\n' + c + '\n</style>' : m; });
    t = t.replace(/<script([^>]*?)\s+src\s*=\s*["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (m, a, s, z) => { const c = ler(s); return c != null && !/module/i.test(a + z) ? '<script' + a + z + '>\n' + c.replace(/<\/script/gi, '<\\/script') + '\n</script>' : m; });
    return t;
  }

  // ---------- 2. páginas soltas → dentro do JS ----------
  function acharPaginasSoltas(arqs) {
    const htmls = Object.keys(arqs).filter((p) => HTML(p) && arqs[p].text != null);
    const usadas = new Map(); // pagina → quem chama
    for (const p of htmls) {
      const t = arqs[p].text, d = dirDe(p);
      const re = /(?:<iframe\b[^>]*?\bsrc\s*=\s*|\.src\s*=\s*|window\.open\s*\(\s*|location\.(?:href\s*=\s*|assign\s*\(\s*)|\bhref\s*=\s*)(["'`])([^"'`]+?\.html?)(?:[?#][^"'`]*)?\1/gi;
      let m; while ((m = re.exec(t))) {
        if (externo(m[2]) || /\$\{/.test(m[2])) continue;
        const alvoP = juntar(d, m[2]); if (!arqs[alvoP] || alvoP === p) continue;
        if (/\bhref\s*=\s*$/i.test(t.slice(Math.max(0, m.index - 6), m.index + 6)) && !/target\s*=/.test(t.slice(m.index, m.index + 200)) && /(^|\/)index\.html?$/i.test(p) === false) { /* link comum entre páginas também serve */ }
        if (!usadas.has(alvoP)) usadas.set(alvoP, new Set()); usadas.get(alvoP).add(p);
      }
    }
    return usadas;
  }
  const CARREGADOR = `/* js/paginas-loader.js — abre as páginas guardadas em js/paginas-embutidas.js (sem arquivo solto) */
(function () {
  'use strict';
  if (window.__skPaginas) return; window.__skPaginas = 1;
  var P = window.SK_PAGINAS || {};
  var EU = (document.currentScript && document.currentScript.src) || window.SK_PAGINAS_LOADER || '';
  var RAIZ = EU.replace(/js\\/paginas-loader\\.js.*$/, '');
  var EMB = RAIZ + 'js/paginas-embutidas.js';
  function aqui() { if (window.SK_PAGINA_ATUAL) return window.SK_PAGINA_ATUAL; var h = location.href.split(/[?#]/)[0]; return h.indexOf(RAIZ) === 0 ? h.slice(RAIZ.length) : ''; }
  function chave(u) {
    if (!u) return null; u = String(u).split(/[?#]/)[0];
    if (/^(?:[a-z][\\w+.-]*:|\\/\\/)/i.test(u)) { if (RAIZ && u.indexOf(RAIZ) === 0) u = u.slice(RAIZ.length); else return null; var o0 = []; u.split('/').forEach(function (s) { if (!s || s === '.') return; if (s === '..') o0.pop(); else o0.push(s); }); u = o0.join('/'); return P[u] ? u : null; }
    var dir = aqui().replace(/[^/]*$/, ''), out = [];
    (u.charAt(0) === '/' ? u.slice(1) : dir + u).split('/').forEach(function (s) { if (!s || s === '.') return; if (s === '..') out.pop(); else out.push(s); });
    var k = out.join('/'); if (P[k]) return k;
    var nome = k.split('/').pop(); for (var q in P) if (q.split('/').pop() === nome) return q;
    return null;
  }
  function html(k) {
    return '<base href="' + RAIZ + k.replace(/[^/]*$/, '') + '"><script>window.SK_PAGINA_ATUAL=' + JSON.stringify(k) + ';window.SK_PAGINAS_LOADER=' + JSON.stringify(EU) + ';<\\/script>' +
      '<script src="' + EMB + '"><\\/script><script src="' + EU + '"><\\/script>' + P[k];
  }
  var desc = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'src');
  Object.defineProperty(HTMLIFrameElement.prototype, 'src', { configurable: true, enumerable: true,
    get: function () { return desc.get.call(this); },
    set: function (v) { var k = chave(v); if (k) { this.removeAttribute('src'); this.dataset.pagina = k; this.srcdoc = html(k); } else desc.set.call(this, v); } });
  function arrumar(f) { if (f.dataset && f.dataset.pagina) return; var k = chave(f.getAttribute('src')); if (k) { f.dataset.pagina = k; f.removeAttribute('src'); f.srcdoc = html(k); } }
  function varrer(r) { if (r.querySelectorAll) r.querySelectorAll('iframe[src]').forEach(arrumar); }
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType !== 1) return; if (n.tagName === 'IFRAME') arrumar(n); else varrer(n); }); if (m.type === 'attributes' && m.target.tagName === 'IFRAME') arrumar(m.target); }); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  if (document.readyState !== 'loading') varrer(document); else document.addEventListener('DOMContentLoaded', function () { varrer(document); });
  var buscar = window.fetch; if (buscar) window.fetch = function (u, o) { var k = typeof u === 'string' ? chave(u) : (u && u.url ? chave(u.url) : null); if (k) return Promise.resolve(new Response(P[k], { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })); return buscar.apply(this, arguments); };
  var abrir = window.open; window.open = function (u) { var k = chave(u); if (!k) return abrir.apply(window, arguments); return abrir.call(window, URL.createObjectURL(new Blob([html(k)], { type: 'text/html' })), arguments[1] || '_blank'); };
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (!a) return; var k = chave(a.getAttribute('href')); if (!k) return; e.preventDefault(); if (a.target === '_blank') { window.open(a.getAttribute('href')); return; } document.open(); document.write(html(k)); document.close(); }, true);
})();
`;
  function principalDe(htmls) {
    return htmls.find((p) => p.toLowerCase() === 'index.html') || htmls.filter((p) => /(^|\/)index\.html?$/i.test(p)).sort((a, b) => a.split('/').length - b.split('/').length)[0] || htmls[0];
  }
  function embutirPaginas(arqs, rel, principal) {
    const htmls = Object.keys(arqs).filter((p) => HTML(p) && arqs[p].text != null && p !== principal);
    if (!htmls.length) return;
    const quem = acharPaginasSoltas(arqs), pag = {}, usadosPorEmbutidas = new Set();
    for (const p of htmls) {
      pag[p] = inline(arqs, p);
      // o css/js que só essa página usava foi para dentro dela
      const d = dirDe(p), t = arqs[p].text;
      t.replace(/<link\b[^>]*href\s*=\s*["']([^"']+\.css)[^"']*["'][^>]*>/gi, (m, h) => { if (!externo(h)) usadosPorEmbutidas.add(juntar(d, h.split(/[?#]/)[0])); return m; });
      t.replace(/<script[^>]*\bsrc\s*=\s*["']([^"']+\.js)[^"']*["'][^>]*>/gi, (m, h) => { if (!externo(h)) usadosPorEmbutidas.add(juntar(d, h.split(/[?#]/)[0])); return m; });
      rel.embutidas.push(p + (quem.has(p) ? '  (aberta por: ' + [...quem.get(p)].join(', ') + ')' : ''));
    }
    arqs['js/paginas-embutidas.js'] = { text: '/* Páginas guardadas dentro do JS pelo 🧩 Modularizar (Mini SK). Para mudar uma: volte o 📸 checkpoint "antes de 🧩", edite o .html e modularize de novo. */\nwindow.SK_PAGINAS = ' + JSON.stringify(pag).replace(/<\/script/gi, '<\\/script') + ';\n' };
    arqs['js/paginas-loader.js'] = { text: CARREGADOR };
    rel.novos.push('js/paginas-embutidas.js', 'js/paginas-loader.js');
    // a principal carrega os dois scripts primeiro (abre qualquer página guardada, até com o nome montado na hora)
    const d = dirDe(principal), tag = '<script src="' + relativo(d, 'js/paginas-embutidas.js') + '"></script><script src="' + relativo(d, 'js/paginas-loader.js') + '"></script>';
    let t = arqs[principal].text;
    t = /<head[^>]*>/i.test(t) ? t.replace(/<head[^>]*>/i, (m) => m + '\n' + tag) : tag + '\n' + t;
    arqs[principal] = { text: t };
    // tira os soltos: as páginas e o css/js que só elas usavam
    const usadosPelaPrincipal = new Set(); const tp = arqs[principal].text;
    tp.replace(/(?:href|src)\s*=\s*["']([^"']+)["']/gi, (m, h) => { if (!externo(h)) usadosPelaPrincipal.add(juntar(d, h.split(/[?#]/)[0])); return m; });
    for (const p of htmls) { delete arqs[p]; rel.tirados.push(p); }
    for (const p of usadosPorEmbutidas) if (arqs[p] && !usadosPelaPrincipal.has(p)) { delete arqs[p]; rel.tirados.push(p + ' (estava só dentro de uma página)'); }
  }

  const tamanho = (fl) => Object.values(fl).reduce((a, r) => a + (r.text != null ? r.text.length : (r.b64 ? r.b64.length * 0.75 : 0)), 0);
  async function transformarTudo(nome) {
    const origem = nome || (fs().project && fs().project.name); if (!origem) throw new Error('Escolha o projeto.');
    if (!fs().project || fs().project.name !== origem) await fs().open(origem);
    const antes = fs().project.files, arqs = JSON.parse(JSON.stringify(antes));
    const rel = { separados: [], embutidas: [], novos: [], tirados: [], travas: 0, avisos: [], origem };
    let htmls = Object.keys(arqs).filter((p) => HTML(p) && arqs[p].text != null);
    if (!htmls.length) throw new Error('Este projeto não tem HTML para modularizar.');
    if (arqs['js/paginas-embutidas.js'] && htmls.length === 1) throw new Error('Este projeto já está modularizado (as páginas já estão dentro do JS).');
    const principal = principalDe(htmls); rel.principal = principal;
    for (const p of htmls) { const r = tirarTravas(arqs[p].text); if (r.n) { arqs[p] = { text: r.t }; rel.travas += r.n; } }
    embutirPaginas(arqs, rel, principal);           // todas as outras páginas vão para dentro do JS (e os soltos saem)
    separar(arqs, principal, rel);                   // a principal: css/ e js/ separados
    const tp = arqs[principal].text;
    if (/<script[^>]+type=["']module["']/i.test(tp)) rel.avisos.push(principal + ': tem <script type="module"> (fica como está)');
    if (/(?:src|href)=["']\/(?!\/)/.test(tp)) rel.avisos.push(principal + ': tem caminho começando com "/" (no GitHub Pages pode dar tela branca — use "./")');
    if (SK.checkpoints && SK.checkpoints.auto) { try { await SK.checkpoints.auto('antes de 🧩 Modularizar'); } catch (e) {} }
    rel.antesN = Object.keys(antes).length; rel.antesKB = Math.round(tamanho(antes) / 1024);
    for (const p of Object.keys(antes)) if (!(p in arqs)) fs().remove(p);
    for (const [p, r] of Object.entries(arqs)) { const a = antes[p]; if (!a || a.text !== r.text) { if (r.text != null) fs().write(p, r.text); else fs().writeRecord(p, r); } }
    if (fs().saveNow) await fs().saveNow();
    rel.depoisN = fs().list().length; rel.depoisKB = Math.round(tamanho(fs().project.files) / 1024);
    return rel;
  }

  // ---------- 🧹 limpar versão modular ----------
  async function acharLixo(nome) {
    if (nome && (!fs().project || fs().project.name !== nome)) await fs().open(nome);
    const lista = fs().list(), achados = [], vistos = new Map();
    let dentro = new Set(); try { const e = fs().read('js/paginas-embutidas.js'); if (e) dentro = new Set(Object.keys(JSON.parse(e.slice(e.indexOf('=') + 1).trim().replace(/;\s*$/, '')))); } catch (x) {}
    for (const p of lista) {
      const r = fs().get(p) || {}, t = r.text, nomeA = p.split('/').pop();
      let por = '';
      if (/(^|\/)(node_modules|dist|\.cache|__pycache__|\.upm|\.local)\//.test(p)) por = 'pasta de lixo (refaz sozinha)';
      else if (/^(\.DS_Store|Thumbs\.db|desktop\.ini)$|\.log$|\.bak$|\.old$|~$/i.test(nomeA)) por = 'arquivo de sobra';
      else if (/-UNICO\.html$/i.test(nomeA)) por = 'cópia de arquivo único (o 🧷 Juntar faz de novo)';
      else if (dentro.has(p)) por = 'já está guardada dentro do JS (paginas-embutidas.js)';
      else if (/^_lixo\//.test(p)) por = 'estava na pasta _lixo';
      else if (/\(\d+\)\.\w+$|[ _-](c[oó]pia|copy|velho|antigo|old|backup)\b/i.test(nomeA)) por = 'parece cópia antiga';
      else if (t != null && !t.trim()) por = 'arquivo vazio';
      if (!por && (t != null || r.b64)) {
        const k = (t != null ? 't' + t : 'b' + r.b64);
        if (k.length > 40) {
          if (!vistos.has(k)) vistos.set(k, p);
          else { // fica o de nome "original"; sai o que parece cópia (nome maior)
            const outro = vistos.get(k), copia = (x) => /(\(\d+\)|[ _-](dup|c[oó]pia|copy|velho|old|\d+))\.\w+$/i.test(x);
            const sai = copia(p) && !copia(outro) ? p : copia(outro) && !copia(p) ? outro : (p.length >= outro.length ? p : outro), fica = sai === p ? outro : p;
            if (sai === outro) { vistos.set(k, p); achados.push({ p: outro, por: 'igual a ' + fica, mover: true }); continue; }
            por = 'igual a ' + fica;
          }
        }
      }
      if (por) achados.push({ p, por, mover: true });
      else if (HTML(p) && t && ((/<style id="tela-firme">/.test(t) && !/id="tela-firme-guarda"/.test(t)) || /id="sem-cache"/.test(t))) achados.push({ p, por: 'tem TRAVA sem guarda (pode congelar) — tiro só a trava, o arquivo fica', trava: true });
    }
    return achados;
  }
  async function limpar(itens) {
    if (SK.checkpoints && SK.checkpoints.auto) { try { await SK.checkpoints.auto('antes de 🧹 Limpar'); } catch (e) {} }
    let apagados = 0, travas = 0;
    for (const it of itens) {
      if (it.trava) { const r = tirarTravas(fs().read(it.p)); fs().write(it.p, r.t); travas += r.n; continue; }
      fs().remove(it.p); apagados++;
    }
    if (fs().saveNow) await fs().saveNow();
    return { apagados, travas, sobrou: fs().list().length };
  }

  // ---------- painel ----------
  async function opcoesProjetos(box) {
    const sel = SK.$('#tu-proj', box); if (!sel) return;
    const todos = await fs().listProjects(); const cur = alvo || (fs().project && fs().project.name);
    sel.innerHTML = todos.map((p) => '<option value="' + E(p.name) + '"' + (p.name === cur ? ' selected' : '') + '>' + E(p.name) + ' · ' + p.files + ' arquivos</option>').join('');
  }
  function montar(box) {
    if (SK.$('#tu-sec', box)) return;
    const d = document.createElement('div'); d.id = 'tu-sec';
    d.style.cssText = 'border:2px solid #2563eb;border-radius:12px;padding:10px;margin:0 0 12px;background:#eff6ff';
    d.innerHTML = '<h3 style="font-size:1rem;margin:0 0 6px">🎯 Qual projeto?</h3>' +
      '<div class="row wrap"><select class="input" id="tu-proj" style="flex:1;min-width:0"></select><button class="btn small" id="tu-abrir">Abrir este</button></div>' +
      '<p class="muted small" style="margin:6px 0">Trabalha <b>no próprio projeto</b> (não cria outro). Antes de mexer tira um 📸 checkpoint — se não gostar, volte por ele.</p>' +
      '<div class="row wrap"><button class="btn primary" id="tu-tudo">🧩 Modularizar o projeto todo</button><button class="btn" id="tu-lixo">🧹 Limpar (apagar o que sobrou)</button></div>' +
      '<div id="tu-st" class="small" style="margin-top:6px"></div>';
    box.insertBefore(d, box.firstChild);
    const st = (h) => { SK.$('#tu-st', box).innerHTML = h; };
    opcoesProjetos(box);
    SK.$('#tu-proj', box).onchange = (e) => { alvo = e.target.value; };
    SK.$('#tu-abrir', box).onclick = async () => { const n = SK.$('#tu-proj', box).value; await fs().open(n); alvo = n; st('📂 Aberto: <b>' + E(n) + '</b>.'); if (SK.modularizar && SK.modularizar.aoAbrir) SK.modularizar.aoAbrir(); };
    SK.$('#tu-tudo', box).onclick = async () => {
      try {
        const n = SK.$('#tu-proj', box).value;
        if (!(await SK.confirm('Modularizar "' + n + '"? As páginas HTML (menos a principal) vão para DENTRO do JS e os arquivos soltos saem. Antes eu tiro um 📸 checkpoint (dá para voltar).', { okText: '🧩 Modularizar' }))) return;
        st('🧩 Modularizando…');
        const r = await transformarTudo(n); alvo = n; opcoesProjetos(box);
        const L = (t, xs) => xs.length ? '<div style="margin-top:4px"><b>' + t + ' (' + xs.length + ')</b><br>' + xs.slice(0, 25).map(E).join('<br>') + (xs.length > 25 ? '<br>…' : '') + '</div>' : '';
        st('✅ <b>' + E(n) + '</b> modularizado. Principal: <code>' + E(r.principal) + '</code>.<br>Antes: ' + r.antesN + ' arquivos (' + r.antesKB + ' KB) → agora: <b>' + r.depoisN + ' arquivos (' + r.depoisKB + ' KB)</b>.' +
          L('📦 Páginas guardadas DENTRO do JS (abrem de lá)', r.embutidas) + L('✂️ Separado em css/ e js/', r.separados) + L('🗑 Saíram (agora estão dentro do JS)', r.tirados) +
          (r.travas ? '<div>🔓 Tirei ' + r.travas + ' trava(s) de tela que congelam o celular.</div>' : '') + L('⚠ Atenção', r.avisos) +
          '<div style="margin-top:6px">Teste no 👁 Preview. Não gostou? 📸 Checkpoints → "antes de 🧩 Modularizar". Depois: 🧹 Limpar.</div>');
        if (SK.modularizar && SK.modularizar.aoAbrir) SK.modularizar.aoAbrir();
      } catch (e) { st('⚠ ' + E(e.message)); }
    };
    SK.$('#tu-lixo', box).onclick = async () => {
      try {
        const n = SK.$('#tu-proj', box).value; const ach = await acharLixo(n); alvo = n;
        if (!ach.length) return st('✅ <b>' + E(n) + '</b> já está limpo: não achei cópia, repetido, vazio, lixo nem trava.');
        st('<b>🧹 Achei ' + ach.length + ' coisa(s) em ' + E(n) + '</b> (desmarque o que quiser manter):<br>' + ach.map((x, i) => '<label class="chk" style="display:block"><input type="checkbox" data-tl="' + i + '" checked> <code>' + E(x.p) + '</code> <span class="muted">— ' + E(x.por) + '</span></label>').join('') +
          '<div class="row wrap" style="margin-top:6px"><button class="btn primary" id="tu-mover">🧹 Apagar os marcados (tira 📸 antes)</button></div>');
        SK.$('#tu-mover', box).onclick = async () => {
          const esc = [...box.querySelectorAll('[data-tl]:checked')].map((c) => ach[+c.dataset.tl]); if (!esc.length) return;
          if (!(await SK.confirm('Apagar ' + esc.filter((x) => !x.trava).length + ' arquivo(s) de "' + n + '"? Antes eu tiro um 📸 checkpoint (dá para voltar).', { danger: true, okText: '🧹 Apagar' }))) return;
          const r = await limpar(esc);
          st('✅ Apaguei <b>' + r.apagados + '</b> arquivo(s)' + (r.travas ? ' e tirei ' + r.travas + ' trava(s)' : '') + '. Sobraram ' + r.sobrou + ' arquivos. Se precisar de algo de volta: 📸 Checkpoints → "antes de 🧹 Limpar".');
        };
      } catch (e) { st('⚠ ' + E(e.message)); }
    };
  }
  function ligar() {
    if (!SK.modularizar || SK.modularizar.__tu) return;
    const orig = SK.modularizar.build;
    SK.modularizar.build = function (container) { const r = orig.apply(this, arguments); try { montar(container); } catch (e) { console.warn(e); } return r; };
    const ao = SK.modularizar.aoAbrir;
    SK.modularizar.aoAbrir = function () { const r = ao ? ao.apply(this, arguments) : undefined; try { const s = document.getElementById('tu-sec'); if (s) opcoesProjetos(s.parentElement); } catch (e) {} return r; };
    SK.modularizar.__tu = true;
  }
  if (SK.modularizar) ligar(); else document.addEventListener('DOMContentLoaded', ligar);
  SK.on && SK.on('project-open', () => { const s = document.getElementById('tu-sec'); if (s) opcoesProjetos(s.parentElement); });
  SK.tudoDeUmaVez = { transformarTudo, acharLixo, limpar, escolher: (n) => { alvo = n; } };
})(window.SK);
