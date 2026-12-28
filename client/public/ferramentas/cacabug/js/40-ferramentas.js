/* =========================================================================
   Caça-Bug — 40-ferramentas.js
   Abre cada ferramenta (Cirurgião, Projeto Lab, Triagem, Perito…) DENTRO do app,
   sem mexer no jeito delas funcionarem:
   - entrega o projeto ativo automaticamente (não precisa importar de novo);
   - faz "baixar" funcionar dentro delas (no celular e no APK);
   - "📌 Guardar relatório" guarda o resultado na aba 📋 Relatórios.
   Cada ferramenta fica em ferramentas/<nome>.js e se registra em
   window.CB_FERRAMENTAS (dá para acrescentar outras depois).
   A ferramenta continua aberta quando você troca de aba (não perde o que fez).
   ========================================================================= */
(function (SK) {
  'use strict';
  const REG = () => window.CB_FERRAMENTAS || [];
  const abertas = new Map(); // id -> { frame, alimentado }
  let atual = null;

  // Entra no começo de cada ferramenta: faz "baixar" passar pelo app
  // 2.33: a ferramenta enxerga o terminal e a ponte do programa do PC (Um por Um: 🧰 instalados, 📦 .exe, Monica)
  const KIT = '<script>try{if(!window.miniskPC&&parent.miniskPC)window.miniskPC=parent.miniskPC}catch(e){}<\/script><script>(function(){var H;try{H=parent.SK}catch(e){}if(!H||!H.download)return;' +
    'function baixar(n,d){var b=(d&&typeof d.size==="number"&&typeof d.slice==="function")?d:new Blob([d]);if(H.ferramentas&&H.ferramentas.baixou)H.ferramentas.baixou(n||"arquivo",b);else H.download(n||"arquivo",b);}' +
    'window.claude=window.claude||{use:function(n){return Promise.resolve(n==="downloads"?{save:function(o){baixar(o.filename,o.data);return Promise.resolve();}}:null);}};' +
    'var G={},C=URL.createObjectURL;URL.createObjectURL=function(o){var u=C.apply(URL,arguments);try{if(o&&typeof o.size==="number")G[u]=o;}catch(e){}return u;};' +
    'function tenta(a){var h=a.href||"";if(!a.hasAttribute("download"))return false;var n=a.getAttribute("download")||h.split("/").pop()||"arquivo";' +
    'if(G[h]){baixar(n,G[h]);return true;}if(h.indexOf("data:")===0){fetch(h).then(function(r){return r.blob();}).then(function(b){baixar(n,b);});return true;}return false;}' +
    'var K=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(tenta(this))return;return K.apply(this,arguments);};' +
    'document.addEventListener("click",function(e){var a=e.target&&e.target.closest&&e.target.closest("a[download]");if(a&&tenta(a)){e.preventDefault();e.stopPropagation();}},true);' +
    '})();<\/script>' +
    // 2.36: ferramenta que não tem __hub recebe o projeto pelo campo de abrir .zip dela mesma
    '<script>window.addEventListener("load",function(){setTimeout(function(){if(window.__hub)return;function campo(){var l=[].slice.call(document.querySelectorAll("input[type=file]")).filter(function(i){return !i.hasAttribute("webkitdirectory")});return l.filter(function(i){return /zip/i.test(i.accept||"")})[0]||l.filter(function(i){return !i.accept})[0]||null}' +
    'if(!campo())return;window.__hub={generico:true,abrir:function(f){var i=campo();if(!i)return Promise.reject(new Error("a ferramenta não tem onde abrir .zip"));var d=new DataTransfer();d.items.add(f);i.files=d.files;i.dispatchEvent(new Event("change",{bubbles:true}));i.dispatchEvent(new Event("input",{bubbles:true}));return Promise.resolve(true)}}},400)})<\/script>';

  function comKit(html) {
    const i = html.search(/<head[^>]*>/i);
    if (i < 0) return KIT + html;
    const f = html.indexOf('>', i) + 1;
    return html.slice(0, f) + KIT + html.slice(f);
  }

  function lista() { return REG(); }
  function porId(id) { return REG().find((f) => f.id === id); }

  /** Espera a ferramenta ficar pronta (o __hub aparece depois que ela carrega). */
  function esperarHub(frame, ms) {
    return new Promise((ok) => {
      const t0 = Date.now();
      (function olha() {
        let h = null;
        try { h = frame.contentWindow && frame.contentWindow.__hub; } catch {}
        if (h) return ok(h);
        if (Date.now() - t0 > (ms || 15000)) return ok(null);
        setTimeout(olha, 150);
      })();
    });
  }

  function criarFrame(f) {
    const host = SK.$('#ferr-host');
    const frame = document.createElement('iframe');
    frame.className = 'ferr-frame';
    frame.title = f.nome;
    frame.setAttribute('allow', 'clipboard-read; clipboard-write; microphone; camera; fullscreen; web-share');
    frame.srcdoc = comKit(f.html);
    host.appendChild(frame);
    const reg = { frame, alimentado: null };
    abertas.set(f.id, reg);
    return reg;
  }

  /** Recria o arquivo DENTRO da janela da ferramenta (algumas bibliotecas recusam arquivo vindo de fora). */
  async function noFrame(frame, arq) {
    const W = frame.contentWindow;
    const bytes = new W.Uint8Array(await arq.arrayBuffer());
    return new W.File([bytes], arq.name, { type: arq.type || 'application/zip' });
  }

  async function alimentar(id, forcar) {
    const f = porId(id), reg = abertas.get(id), P = SK.projeto.ativo;
    if (!f || !reg || !f.alimenta || !P) return;
    if (!forcar && reg.alimentado === P.id) return;
    const hub = await esperarHub(reg.frame);
    if (!hub || !hub.abrir) { SK.toast('Esta ferramenta não recebeu o projeto sozinha: use o botão de importar dela.', 'error'); return; }
    const arq = await SK.projeto.arquivoZip(P.id);
    try { await hub.abrir(await noFrame(reg.frame, arq), 'A'); reg.alimentado = P.id; SK.toast('Projeto "' + P.nome + '" entregue ao ' + f.nome + '.'); }
    catch (e) { SK.toast('Não consegui entregar o projeto: ' + e.message, 'error'); }
  }

  async function abrir(id) {
    const f = porId(id);
    if (!f) return;
    SK.app.irPara('ferramenta');
    atual = id;
    SK.$('#ferr-titulo').textContent = f.icone + ' ' + f.nome;
    SK.$('#ferr-mandar').hidden = !f.alimenta;
    for (const [k, r] of abertas) r.frame.hidden = k !== id;
    const reg = abertas.get(id) || criarFrame(f);
    reg.frame.hidden = false;
    if (f.alimenta && SK.projeto.ativo) alimentar(id);
  }

  /** Projeto Lab com duas versões (A e B): Comparar A × B dele, linha por linha. */
  async function abrirComparacao(idA, idB) {
    await abrir('projeto-lab');
    const reg = abertas.get('projeto-lab');
    const hub = await esperarHub(reg.frame);
    if (!hub) { SK.toast('O Projeto Lab não carregou.', 'error'); return; }
    await hub.abrir(await noFrame(reg.frame, await SK.projeto.arquivoZip(idA)), 'A');
    await hub.abrir(await noFrame(reg.frame, await SK.projeto.arquivoZip(idB)), 'B');
    reg.alimentado = null;
    SK.toast('Projeto Lab: versão A e versão B carregadas.');
  }

  async function guardarRelatorio() {
    const f = porId(atual), reg = abertas.get(atual);
    if (!f || !reg) return;
    let texto = '';
    try { const h = reg.frame.contentWindow.__hub; if (h && h.relatorio) texto = String(await h.relatorio() || ''); } catch {}
    if (!texto.trim()) {
      let corpo = '';
      try { corpo = reg.frame.contentDocument.body.innerText || ''; } catch {}
      if (!corpo.trim()) { SK.toast('Ainda não há resultado para guardar nesta ferramenta.', 'error'); return; }
      const ok = await SK.confirm('Esta ferramenta ainda não gerou um relatório próprio. Guardar o TEXTO DA TELA como está?', { okText: 'Guardar a tela' });
      if (!ok) return;
      texto = corpo;
    }
    const P = SK.projeto.ativo;
    await SK.relatorios.guardar({ ferramenta: f.icone + ' ' + f.nome, projeto: P ? P.id : null, projetoNome: P ? P.nome : '(sem projeto)', texto });
  }

  // 2.0: quando uma ferramenta gera um .zip, ele pode virar projeto do Caça-Bug e seguir para outra ferramenta
  // 26/12: entrega arquivo(s) a QUALQUER ferramenta (pelo __hub dela ou pelo campo de abrir arquivo que combina)
  async function entregar(id, files) {
    await abrir(id); const reg = abertas.get(id); if (!reg) return;
    for (let i = 0; i < 40; i++) { let ok = false; try { const d = reg.frame.contentWindow.document; ok = d.readyState === 'complete' && !!d.body; } catch (e) {} if (ok) break; await new Promise((r) => setTimeout(r, 150)); }
    await new Promise((r) => setTimeout(r, 500));
    const w = reg.frame.contentWindow, d = w.document; const fs = []; for (const x of files) fs.push(await noFrame(reg.frame, x));
    const ext = (fs[0].name.split('.').pop() || '').toLowerCase(), img = /^image\//.test(fs[0].type);
    if (w.__hub && w.__hub.abrir && !(w.__hub.generico && ext !== 'zip')) { for (const x of fs) await w.__hub.abrir(x, 'A'); return true; }
    if (typeof w.__receber === 'function') { for (const x of fs) await w.__receber(x); return true; }
    const nota = (i) => { let p = 0; const a = (i.accept || '').toLowerCase(); if (i.webkitdirectory) p -= 5; if (!a || a.includes('*')) p += 1; if (a.includes('.' + ext)) p += 5; if (img && a.includes('image')) p += 5; if (ext === 'zip' && a.includes('zip')) p += 3; if (i.multiple && fs.length > 1) p += 1; return p; };
    const ins = [...d.querySelectorAll('input[type=file]')].sort((a, b) => nota(b) - nota(a));
    if (ins.length) { const i = ins[0], dt = new w.DataTransfer(); (i.multiple ? fs : fs.slice(0, 1)).forEach((x) => dt.items.add(x)); i.files = dt.files; i.dispatchEvent(new w.Event('input', { bubbles: true })); i.dispatchEvent(new w.Event('change', { bubbles: true })); return true; }
    const alvo = d.querySelector('[class*=drop],[id*=drop],[class*=solta],[id*=solta],[class*=arrast],[id*=arrast],textarea');
    if (alvo && alvo.tagName === 'TEXTAREA' && /^text|json|javascript|markdown/.test(fs[0].type || 'text/')) { alvo.value = await fs[0].text(); alvo.dispatchEvent(new w.Event('input', { bubbles: true })); return true; }
    if (alvo) { const dt = new w.DataTransfer(); fs.forEach((x) => dt.items.add(x)); alvo.dispatchEvent(new w.DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); return true; }
    return false;
  }
  function escolherFerramenta(titulo, fazer) {
    const L = REG().filter((f) => f.id !== atual);
    const w = document.createElement('div'); w.className = 'modal-wrap';
    w.innerHTML = '<div class="modal"><h3>' + SK.esc(titulo) + '</h3><input class="inp" placeholder="Procurar ferramenta…"><div class="ia-lista" style="max-height:55vh;overflow:auto"></div><div class="row end"><button class="btn" data-x>Fechar</button></div></div>';
    document.body.appendChild(w); const lista = w.querySelector('.ia-lista'), busca = w.querySelector('input');
    const pintar = () => { const q = busca.value.toLowerCase(); lista.innerHTML = L.filter((f) => (f.nome + ' ' + f.desc).toLowerCase().includes(q)).map((f) => '<button class="btn small" style="display:block;width:100%;text-align:left;margin:3px 0" data-f="' + f.id + '">' + f.icone + ' ' + SK.esc(f.nome) + '</button>').join(''); };
    busca.oninput = pintar; pintar();
    w.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) { w.remove(); fazer(b.dataset.f); return; } if (e.target === w || e.target.closest('[data-x]')) w.remove(); });
  }
  async function passar(nome, blob, para) {
    const f = new File([blob], nome, { type: blob.type || '' });
    try { const ok = await entregar(para, [f]); SK.toast(ok ? '📤 "' + nome + '" entregue ao ' + porId(para).nome + '.' : 'Esta ferramenta não tem onde receber arquivo — abra a parte de importar dela e use 📥 Arquivo.', ok ? 'ok' : 'error'); }
    catch (e) { SK.toast('Não consegui entregar: ' + e.message, 'error'); }
  }
  // 26/12: o que a ferramenta gera NÃO baixa sozinho — pergunta para onde vai (chat, outra ferramenta ou baixar)
  function baixou(nome, blob) {
    const zip = /\.zip$/i.test(nome) && window.__receber;
    const w = document.createElement('div'); w.className = 'modal-wrap';
    w.innerHTML = '<div class="modal"><h3>A ferramenta gerou "' + SK.esc(nome) + '"</h3><p class="muted small">' + SK.bytes(blob.size) + ' — para onde vai?</p>' +
      '<div style="display:grid;gap:8px">' +
      '<button class="btn primary" data-v="chat">💬 Mandar para o chat (Um por Um / AI Studio)</button>' +
      '<button class="btn" data-v="outra">📤 Passar para outra ferramenta</button>' +
      (zip ? '<button class="btn" data-v="proj">📁 Guardar como projeto do Caça-Bug</button>' : '') +
      '<button class="btn" data-v="baixar">⬇ Baixar no celular</button>' +
      '<button class="btn" data-v="x">Fechar</button></div></div>';
    document.body.appendChild(w);
    w.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-v]'); if (!b && e.target !== w) return; w.remove(); const v = b ? b.dataset.v : 'x';
      const arq = new File([blob], nome, { type: blob.type || '' });
      try {
        if (v === 'chat') { SK.app.irPara('ia'); await new Promise((r) => setTimeout(r, 400)); await SK.ia.entregarAoChat([arq]); }
        else if (v === 'outra') escolherFerramenta('📤 Para qual ferramenta vai "' + nome + '"?', (id) => passar(nome, blob, id));
        else if (v === 'proj') await window.__receber(new File([blob], nome, { type: 'application/zip' }));
        else if (v === 'baixar') SK.download(nome, blob);
      } catch (er) { SK.toast('Não consegui: ' + er.message, 'error'); }
    });
  }

  const GRUPOS = [['novos', '🤖 Do Haiku e do Claude (novos 26/12)'], ['erros', '🐞 Achar e consertar erros'], ['entender', '🔍 Entender o projeto'], ['arquivos', '📂 Arquivos e zip'], ['publicar', '🚀 Preparar e publicar'], ['banco', '🗄️ Banco de dados'], ['codigo', '💬 IA e código'], ['outras', '🧰 Outras']];
  const GRUPO_ANTIGAS = { cirurgiao: 'erros', triagem: 'erros', 'projeto-lab': 'entender', 'analisador-universal': 'entender', raiox: 'arquivos', desembrulhar: 'arquivos', 'gerador-eas': 'publicar', 'ai-code-studio': 'codigo', perito: 'outras' };
  // 2.9: as PARECIDAS (fazem quase a mesma coisa) ficam guardadas embaixo da principal, fechadas — nada foi apagado
  const PARECIDA = { 'scanner-pro': 'cirurgiao', 'cirurgiao-juridico': 'cirurgiao', 'raiox-projetos': 'cirurgiao', 'corretor-auto': 'analisador-corretor',
    'analisador-projeto': 'projeto-lab', 'analisador-universal': 'projeto-lab', raiox: 'raiox-pacotes', 'leitor-backup': 'leitor' };
  const parecidaDe = (f) => f.parecida || PARECIDA[f.id] || '';
  function montarLista(box) {
    const P = SK.projeto.ativo;
    box.innerHTML = (P ? '<p class="muted">As ferramentas recebem o projeto <b>' + SK.esc(P.nome) + '</b> sozinhas.</p>' : '<p class="aviso">Nenhum projeto escolhido: as ferramentas abrem vazias (você importa dentro delas). Para elas receberem sozinhas, escolha um projeto na aba 📁 Projetos.</p>') +
      '<input type="search" id="ferr-busca" placeholder="🔎 Procurar ferramenta" style="width:100%;margin:6px 0 4px;padding:10px 12px;font-size:16px;border-radius:10px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit">' +
      '<div id="ferr-grupos"></div>' +
      '<p class="muted small">As ferramentas buscam alguns componentes na internet na primeira vez (leitor de .zip). Depois de abertas, continuam abertas enquanto o app estiver aberto.</p>';
    const cartao = (f) => '<button class="cartao-ferr" data-ferr="' + f.id + '"><span class="ic">' + f.icone + '</span><b>' + SK.esc(f.nome) + '</b><span class="muted small">' + SK.esc(f.desc) + '</span>' + (f.alimenta ? '<span class="tag">recebe o projeto</span>' : '') + '</button>';
    const pintar = () => {
      const q = (SK.$('#ferr-busca').value || '').toLowerCase().trim();
      const L = lista().filter((f) => !q || (f.nome + ' ' + f.desc).toLowerCase().includes(q));
      const nomeDe = (id) => { const x = REG().find((y) => y.id === id); return x ? x.icone + ' ' + x.nome : id; };
      SK.$('#ferr-grupos').innerHTML = GRUPOS.map(([g, t]) => {
        const it = L.filter((f) => (f.grupo || GRUPO_ANTIGAS[f.id] || 'outras') === g);
        if (!it.length) return '';
        const princ = q ? it : it.filter((f) => !parecidaDe(f)), par = q ? [] : it.filter((f) => parecidaDe(f));
        return '<h3 class="sub">' + t + ' (' + princ.length + ')</h3><div class="grade-ferr">' + princ.map(cartao).join('') + '</div>' +
          (par.length ? '<details class="parecidas" style="margin:4px 0 12px"><summary class="muted small" style="cursor:pointer;padding:6px 0">🗄 Parecidas (' + par.length + ') — fazem quase o mesmo que as de cima; ficam guardadas aqui</summary><div class="grade-ferr">' +
            par.map((f) => cartao(f).replace('</span></button>', '</span><span class="muted small">≈ ' + SK.esc(nomeDe(parecidaDe(f))) + '</span></button>')).join('') + '</div></details>' : '');
      }).join('');
    };
    SK.$('#ferr-busca').oninput = pintar; pintar();
    box.onclick = (e) => { const b = e.target.closest('[data-ferr]'); if (b) abrir(b.dataset.ferr); };
  }

  // 2.9: o que a ferramenta produziu vai para o CHAT (o que estiver escolhido na aba 🤖 IA)
  function pegarTexto(frame) {
    let d; try { d = frame.contentDocument; } catch (e) { d = null; } if (!d) return '';
    const sel = String((frame.contentWindow.getSelection && frame.contentWindow.getSelection()) || ''); if (sel.trim()) return sel;
    const mao = d.getElementById('mao'); if (mao && mao.value && mao.value.trim()) return mao.value;
    const c = d.querySelectorAll('textarea,output,pre,#resultado,.resultado,#saida,.saida,#output,.output,#relatorio,.relatorio');
    for (let i = c.length - 1; i >= 0; i--) { const v = c[i].value != null && c[i].tagName !== 'OUTPUT' ? c[i].value : c[i].innerText; if (String(v || '').trim().length > 20) return v; }
    return '';
  }
  async function mandarChat() {
    const f = porId(atual), reg = abertas.get(atual); if (!f || !reg) return;
    let t = pegarTexto(reg.frame);
    if (!t.trim()) { try { const h = reg.frame.contentWindow.__hub; if (h && h.relatorio) t = String(await h.relatorio() || ''); } catch {} }
    if (!t.trim()) { try { t = String(reg.frame.contentWindow.document.body.innerText || '').replace(/\n{3,}/g, '\n\n'); } catch {} } // 26/12: sem resultado separado → manda o que está na tela
    if (!t.trim()) return SK.toast('A tela desta ferramenta está vazia: abra o projeto ou um arquivo nela primeiro.', 'error');
    if (t.length > 120000) t = t.slice(0, 120000) + '\n\n(… cortei: era grande demais)';
    SK.ia.colar(f.icone + ' ' + f.nome + (SK.projeto.ativo ? ' — ' + SK.projeto.ativo.nome : ''), t);
  }
  async function mandarTerminal() {
    if (!SK.projeto.ativo) return SK.toast('Escolha um projeto em 📁 Projetos primeiro.', 'error');
    SK.app.irPara('terminal');
    try { await SK.terminal.mandarProjeto(); } catch (e) { SK.toast('Terminal: ' + e.message, 'error'); }
  }
  SK.ferramentas = { entregar, passar, escolherFerramenta, mandarChat, mandarTerminal, lista, abrir, baixou, abrirComparacao, alimentar: () => alimentar(atual, true), guardarRelatorio, montarLista, comKit, get atual() { return atual; } };
})(window.SK);
