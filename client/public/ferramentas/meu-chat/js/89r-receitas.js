/* =========================================================================
   Meu Chat — 89r-receitas.js (25/12-A) · 📒 RECEITAS que NÃO se perdem
   - guarda comandos (▶ roda no ⌨️ terminal), códigos (👁 ver inteiro) e notas
   - 📥 tira as receitas de um .md sozinho (cada bloco ``` vira uma receita)
   - 📒 em cada bloco de código da conversa; 📒 e ▶ no 🧪 playground
   - ficam em "meuchat:receitas" → vão junto no backup do Meu Chat
   ========================================================================= */
(function (MC) {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const E = MC.esc;
  const K = 'meuchat:receitas';
  let filtro = '', rascunhoCmd = '';
  const todas = () => { try { return JSON.parse(localStorage.getItem(K) || '[]'); } catch (e) { return []; } };
  function gravar(l) { try { localStorage.setItem(K, JSON.stringify(l)); } catch (e) { MC.aviso('Não consegui guardar (celular cheio?)', 'erro'); return; } const p = $('#painel-receitas'); if (p && !p.hidden) pintar(); }
  const SHELL = /^\s*(\$\s*)?(npm|npx|node|pnpm|yarn|cd|ls|pkg|apt|git|python3?|pip3?|termux-|mkdir|rm|cp|mv|cat|echo|curl|wget|unzip|zip|chmod|export|bash|sh|ollama|ttyd|deno|bun|tsc|vite|dir|start|winget)\b/m;
  function tipoDe(t, lang) {
    const l = String(lang || '').toLowerCase();
    if (/^(bash|sh|shell|zsh|console|terminal|termux|cmd|powershell|ps1|bat)$/.test(l)) return 'comando';
    if (/^(md|markdown|txt|text)$/.test(l)) return 'nota';
    if (l) return 'codigo';
    if (/^\s*<(!doctype|html|div|svg)/i.test(t) || (/\b(function|const|import|export|class)\b/.test(t) && /[{};]/.test(t))) return 'codigo';
    if (SHELL.test(t) && t.split('\n').length <= 30) return 'comando';
    return 'nota';
  }
  const tituloDe = (t) => (String(t).split('\n').map((s) => s.trim()).filter(Boolean)[0] || 'receita').replace(/^[#$>\s/*-]+/, '').slice(0, 60);
  function guardar(texto, lang, titulo, quieto) {
    texto = String(texto || '').replace(/\s+$/, ''); if (!texto.trim()) return null;
    const l = todas(), igual = l.find((r) => r.texto === texto);
    if (igual) { if (!quieto) MC.aviso('📒 Essa receita já estava guardada.', 'ok'); return igual; }
    const r = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), titulo: titulo || tituloDe(texto), tipo: tipoDe(texto, lang), lang: lang || '', texto, quando: Date.now() };
    l.unshift(r); gravar(l); if (!quieto) MC.aviso('📒 Guardado nas Receitas: ' + r.titulo, 'ok'); return r;
  }
  function doMD(md, origem) {
    const L = String(md).split('\n'); let cab = '', antes = '', n = 0;
    for (let i = 0; i < L.length; i++) {
      const m = L[i].match(/^\s*(```+|~~~+)\s*([\w+#.-]*)/);
      if (m) { const fim = m[1], lang = m[2] || '', corpo = []; i++; while (i < L.length && !L[i].trim().startsWith(fim)) { corpo.push(L[i]); i++; }
        const tit = [cab, antes].filter(Boolean).join(' — ').slice(0, 80); if (guardar(corpo.join('\n'), lang, tit || undefined, true)) n++; antes = ''; }
      else { const h = L[i].match(/^\s*#{1,6}\s+(.+)/); if (h) { cab = h[1].trim(); antes = ''; } else if (L[i].trim()) antes = L[i].trim().replace(/[:*_`]+/g, '').slice(0, 60); }
    }
    MC.aviso(n ? '📒 ' + n + ' receita(s) tirada(s) de ' + (origem || 'o .md') + '.' : 'Não achei blocos de código (```) nesse texto.', n ? 'ok' : 'erro');
    return n;
  }
  const md = () => '# 📒 Receitas\n\n' + todas().map((r) => '## ' + r.titulo + '\n\n```' + (r.lang || (r.tipo === 'comando' ? 'bash' : '')) + '\n' + r.texto + '\n```\n').join('\n');
  const EXT = { bash: 'sh', sh: 'sh', html: 'html', javascript: 'js', js: 'js', tsx: 'tsx', jsx: 'jsx', ts: 'ts', css: 'css', python: 'py', py: 'py', json: 'json', md: 'md' };
  const ICO = { comando: '▶', codigo: '🧩', nota: '📝' };
  function painel() {
    let p = $('#painel-receitas'); if (!p) { p = document.createElement('aside'); p.id = 'painel-receitas'; p.className = 'painel'; p.hidden = true; document.body.appendChild(p); p.onclick = clique; }
    pintar(); MC.abrirPainel('painel-receitas');
  }
  function pintar() {
    const p = $('#painel-receitas'); if (!p) return;
    const l = todas(), f = filtro.toLowerCase(), v = l.filter((r) => !f || (r.titulo + ' ' + r.texto).toLowerCase().includes(f));
    p.innerHTML = '<div class="cab"><b>📒 Receitas (' + l.length + ')</b><button class="ic" data-fechar>✕</button></div>' +
      '<div style="border:2px solid #2f81f7;border-radius:10px;padding:8px;margin:6px 0"><b>⌨️ Comando rápido</b><textarea class="campo" id="rc-cmd" rows="2" placeholder="escreva o comando (ex.: npm start)" style="width:100%;margin-top:4px;font-family:monospace">' + E(rascunhoCmd) + '</textarea>' +
      '<div class="linha" style="flex-wrap:wrap"><button class="bt peq primario" data-r="cmd-rodar">▶ Rodar agora</button><button class="bt peq" data-r="cmd-guardar">💾 Guardar</button><button class="bt peq primario" data-r="cmd-ambos">💾▶ Guardar e rodar</button></div></div>' +
      '<p class="mudo pequeno">Ficam guardadas neste aparelho e vão junto no 💾 backup. ▶ roda no ⌨️ terminal; 👁 mostra inteiro.</p>' +
      '<div class="linha" style="flex-wrap:wrap"><button class="bt primario" data-r="nova">➕ Nova</button><button class="bt" data-r="colar">📋 Colar</button><label class="bt">📥 Tirar de um .md<input type="file" accept=".md,.txt,.markdown" hidden id="rc-md"></label><button class="bt" data-r="baixar">⤓ Baixar todas</button></div>' +
      '<input class="campo" id="rc-busca" placeholder="🔎 procurar…" value="' + E(filtro) + '" style="width:100%;margin:6px 0"><div id="rc-form"></div>' +
      (v.length ? v.map((r) => '<div class="rc" data-id="' + r.id + '" style="border:1px solid var(--linha,#e5e7eb);border-radius:10px;padding:8px;margin:6px 0">' +
        '<div class="linha" style="align-items:center"><b style="flex:1;min-width:0">' + ICO[r.tipo] + ' ' + E(r.titulo) + '</b><span class="mudo pequeno">' + r.tipo + (r.lang ? ' · ' + E(r.lang) : '') + '</span></div>' +
        '<pre style="max-height:130px;overflow:auto;white-space:pre-wrap;word-break:break-all;font-size:.8rem;margin:6px 0">' + E(r.texto.slice(0, 1500)) + (r.texto.length > 1500 ? '\n…' : '') + '</pre>' +
        '<div class="linha" style="flex-wrap:wrap">' + (r.tipo === 'comando' || SHELL.test(r.texto) ? '<button class="bt peq primario" data-a="rodar">▶ Terminal</button>' : '') + '<button class="bt peq" data-a="ver">👁 Ver</button><button class="bt peq" data-a="caixa">💬</button><button class="bt peq" data-a="copiar">📋</button><button class="bt peq" data-a="editar">✏️</button><button class="bt peq" data-a="apagar">🗑</button></div></div>').join('')
        : '<p class="mudo pequeno">' + (l.length ? 'Nada com "' + E(filtro) + '".' : 'Nenhuma receita ainda. Toque ➕ Nova, 📥 Tirar de um .md, ou o 📒 em cada bloco de código da conversa.') + '</p>');
    $('#rc-cmd').oninput = (e) => { rascunhoCmd = e.target.value; };
    $('#rc-busca').oninput = (e) => { filtro = e.target.value; const pos = e.target.selectionStart; pintar(); const b = $('#rc-busca'); b.focus(); try { b.setSelectionRange(pos, pos); } catch (x) {} };
    $('#rc-md').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) doMD(await f.text(), f.name); };
  }
  function form(r) {
    const fx = $('#rc-form'); r = r || { titulo: '', texto: '', lang: '' };
    fx.innerHTML = '<div style="border:2px solid #2f81f7;border-radius:10px;padding:8px;margin:6px 0"><input class="campo" id="rc-t" placeholder="título" value="' + E(r.titulo) + '" style="width:100%"><input class="campo" id="rc-l" placeholder="linguagem (bash, html… pode deixar vazio)" value="' + E(r.lang) + '" style="width:100%;margin-top:4px"><textarea class="campo" id="rc-x" rows="7" placeholder="comando, código ou texto" style="width:100%;margin-top:4px;font-family:monospace">' + E(r.texto) + '</textarea><div class="linha"><button class="bt primario" id="rc-ok">💾 Guardar</button><button class="bt" id="rc-no">Cancelar</button></div></div>';
    $('#rc-no').onclick = () => { fx.innerHTML = ''; };
    $('#rc-ok').onclick = () => { const t = $('#rc-x').value, ti = $('#rc-t').value.trim(), lg = $('#rc-l').value.trim(); if (!t.trim()) return MC.aviso('Escreva alguma coisa.', 'erro');
      if (r.id) { const l = todas(), x = l.find((y) => y.id === r.id); if (x) { x.texto = t; x.titulo = ti || tituloDe(t); x.lang = lg; x.tipo = tipoDe(t, lg); } gravar(l); MC.aviso('📒 Atualizada.', 'ok'); } else guardar(t, lg, ti || undefined); };
  }
  async function clique(e) {
    if (e.target.closest('[data-fechar]')) return MC.fecharPaineis();
    const b = e.target.closest('[data-r],[data-a]'); if (!b) return;
    const r0 = b.dataset.r;
    if (r0 === 'nova') return form();
    if (r0 && r0.indexOf('cmd-') === 0) { const t = ($('#rc-cmd').value || '').trim(); if (!t) return MC.aviso('Escreva o comando primeiro.', 'erro');
      if (r0 !== 'cmd-rodar') { guardar(t, 'bash'); }
      if (r0 !== 'cmd-guardar') { if (!MC.terminal) return MC.aviso('O terminal não está disponível.', 'erro'); rascunhoCmd = ''; MC.fecharPaineis(); return MC.terminal.rodar(t); }
      rascunhoCmd = ''; return pintar(); }
    if (r0 === 'colar') { let t = ''; try { t = await navigator.clipboard.readText(); } catch (x) {} if (!t) t = prompt('Cole aqui o texto:') || ''; if (!t.trim()) return; if (/```/.test(t)) doMD(t, 'o texto colado'); else guardar(t); return; }
    if (r0 === 'baixar') return MC.baixar('receitas.md', md());
    const card = b.closest('.rc'); if (!card) return; const l = todas(), r = l.find((x) => x.id === card.dataset.id); if (!r) return;
    const a = b.dataset.a;
    if (a === 'rodar') { if (!MC.terminal) return MC.aviso('O terminal não está disponível.', 'erro'); MC.fecharPaineis(); return MC.terminal.rodar(r.texto); }
    if (a === 'ver') return MC.verArquivo((r.titulo || 'receita').replace(/[^\wÀ-ÿ.-]+/g, '-') + '.' + (EXT[(r.lang || '').toLowerCase()] || (r.tipo === 'comando' ? 'sh' : r.tipo === 'nota' ? 'md' : 'txt')), r.texto);
    if (a === 'caixa') { MC.fecharPaineis(); const ent = $('#entrada'); ent.value += (ent.value ? '\n\n' : '') + '```' + (r.lang || '') + '\n' + r.texto + '\n```\n'; ent.dispatchEvent(new Event('input')); ent.focus(); return; }
    if (a === 'copiar') return MC.copiar(r.texto);
    if (a === 'editar') return form(r);
    if (a === 'apagar') { if (confirm('Apagar a receita "' + r.titulo + '"?')) { gravar(l.filter((x) => x.id !== r.id)); MC.aviso('🗑 Apagada.', 'ok'); } }
  }
  // 📒 em cada bloco de código da conversa
  function enfeitar(raiz) {
    (raiz || document).querySelectorAll('.codigo').forEach((cb) => {
      if (cb.dataset.rc) return; const cab = cb.querySelector('.cab-cod'); if (!cab) return; cb.dataset.rc = '1';
      const lang = ((cab.querySelector('b') || {}).textContent || '').trim();
      const code = () => ((cb.querySelector('pre code') || cb.querySelector('pre') || cb.querySelector('code') || {}).textContent || '');
      const g = document.createElement('button'); g.className = 'bt peq'; g.textContent = '📒'; g.title = 'Guardar nas Receitas (não se perde)';
      g.onclick = (e) => { e.stopPropagation(); if (/^(md|markdown)$/i.test(lang) && /```/.test(code())) doMD(code(), 'este bloco'); else guardar(code(), lang); };
      cab.appendChild(g);
    });
  }
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) enfeitar(n); }).observe(document.body, { childList: true, subtree: true });
  // botão no topo
  function botaoTopo() {
    if ($('#bt-receitas')) return; const ref = $('#bt-codigos'); if (!ref) return;
    const b = document.createElement('button'); b.className = 'ic'; b.id = 'bt-receitas'; b.title = 'Receitas (comandos e códigos guardados)'; b.setAttribute('aria-label', 'Receitas'); b.textContent = '📒';
    b.onclick = painel; ref.parentNode.insertBefore(b, ref.nextSibling);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { botaoTopo(); enfeitar(); }); else { botaoTopo(); enfeitar(); }
  MC.receitas = { abrir: painel, guardar, doMD, todas };
})(window.MC);
