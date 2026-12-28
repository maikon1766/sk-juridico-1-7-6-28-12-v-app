/* =========================================================================
   Mini SK — 97h-tela-e-duvidas.js (26/12)
   📱 TELA — esticar / travar, direto NO PROJETO ABERTO (sem caixinha, sem baixar, sem repetir):
      🔍 mostra página por página o que estica e o que trava;
      🔒 Firme igual ao Caça-Bug: põe a MESMA trava do Caça-Bug (que funciona no celular dele)
         + o guarda que, se a tela travar, solta sozinho e lembra;
      🔓 Soltar tudo: tira as travas (estica, mas nunca congela).
      Antes de mexer tira 📸 checkpoint.
   💬 DÚVIDAS — aba só do Um por Um (o chat econômico), separada do Caça-Bug e da IA do Mini SK.
   ========================================================================= */
(function (SK) {
  'use strict';
  const fs = () => SK.fs;
  const E = (s) => SK.esc(String(s == null ? '' : s));
  const ESTILO = "<style id=\"tela-firme\">html{height:100%;overflow:hidden;overscroll-behavior:auto!important}body{position:fixed;inset:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain}</style>";
  const GUARDA = "<script id=\"tela-firme-guarda\">(function(){var K=\"tela-firme:desligada:\"+location.pathname;function desligar(){var s=document.getElementById(\"tela-firme\");if(s)s.remove();var n=document.createElement(\"style\");n.textContent=\"html,body{overscroll-behavior:auto!important}\";(document.head||document.documentElement).appendChild(n);}try{if(localStorage.getItem(K)===\"1\"){desligar();return;}}catch(e){}var y0=0,el=null,p0=0,falhas=0;function rol(n){for(;n&&n.nodeType===1;n=n.parentElement){var c=getComputedStyle(n);if(/(auto|scroll)/.test(c.overflowY)&&n.scrollHeight>n.clientHeight+2)return n;}return null;}addEventListener(\"touchstart\",function(e){if(e.touches.length!==1){el=null;return;}y0=e.touches[0].clientY;el=rol(e.target);p0=el?el.scrollTop:0;},{passive:true,capture:true});addEventListener(\"touchend\",function(e){if(!el)return;var dy=e.changedTouches[0].clientY-y0;if(Math.abs(dy)<60)return;var a=el,pp=p0,max=a.scrollHeight-a.clientHeight,podia=dy<0?pp<max-2:pp>2;if(!podia)return;setTimeout(function(){if(Math.abs(a.scrollTop-pp)<1){falhas++;if(falhas>=2){try{localStorage.setItem(K,\"1\")}catch(x){}desligar();}}else falhas=0;},300);},{passive:true,capture:true});})();<\/script>";
  const HTML = (p) => /\.html?$/i.test(p) && !/(^|\/)(node_modules|dist|\.git)\//.test(p);
  const CSS = (p) => /\.css$/i.test(p) && !/(^|\/)(node_modules|dist)\//.test(p);
  const RAIZ = /(^|[},;\s])(html|body|\*|:root|html\s*,\s*body|body\s*,\s*html|html\s*,\s*body\s*,\s*\*)\s*\{([^}]*)\}/gi;

  function analisar(t) {
    const r = { cb: /<style id="tela-firme">/.test(t) && /id="tela-firme-guarda"/.test(t), firmeSemGuarda: /<style id="tela-firme">/.test(t) && !/id="tela-firme-guarda"/.test(t), travas: [], estica: false };
    if (/id="sem-cache"/.test(t)) r.travas.push('script "sem-cache"');
    let m; const semCB = t.replace(/<style id="tela-firme">[\s\S]*?<\/style>/, '');
    RAIZ.lastIndex = 0;
    while ((m = RAIZ.exec(semCB))) {
      const sel = m[2].replace(/\s+/g, ''), d = m[3];
      if (/overscroll-behavior[^;]*:\s*none/i.test(d)) r.travas.push(sel + ' { overscroll-behavior: none } (congela no seu celular)');
      if (/touch-action\s*:\s*none/i.test(d)) r.travas.push(sel + ' { touch-action: none } (não deixa rolar)');
      if (/position\s*:\s*fixed/i.test(d) && sel === 'body' && !/overflow(-y)?\s*:\s*(auto|scroll)/i.test(d)) r.travas.push('body { position: fixed } sem rolagem');
    }
    if (/addEventListener\(\s*['"]touchmove['"][\s\S]{0,200}preventDefault/.test(t)) r.travas.push('JavaScript que bloqueia o dedo (touchmove + preventDefault)');
    r.estica = !r.cb && !r.firmeSemGuarda && !r.travas.length;
    return r;
  }
  function soltar(t) {
    let n = 0;
    t = t.replace(/<style id="tela-firme">[\s\S]*?<\/style>/gi, () => { n++; return ''; })
      .replace(/<script id="tela-firme-guarda">[\s\S]*?<\/script>/gi, () => { n++; return ''; })
      .replace(/<script[^>]*id="sem-cache"[^>]*>[\s\S]*?<\/script>/gi, () => { n++; return ''; });
    t = t.replace(RAIZ, (m, a, sel, d) => {
      const d2 = d.replace(/overscroll-behavior(-[xy])?\s*:\s*none\s*(!important)?\s*;?/gi, () => { n++; return ''; })
        .replace(/touch-action\s*:\s*none\s*(!important)?\s*;?/gi, () => { n++; return ''; });
      return d2 === d ? m : m.replace(d, d2);
    });
    return { t, n };
  }
  function firmar(t) {
    const s = soltar(t); t = s.t;
    const bloco = ESTILO + GUARDA;
    if (/<head[^>]*>/i.test(t)) t = t.replace(/<head[^>]*>/i, (m) => m + '\n' + bloco);
    else if (/<html[^>]*>/i.test(t)) t = t.replace(/<html[^>]*>/i, (m) => m + '<head>' + bloco + '</head>');
    else t = bloco + t;
    return t;
  }
  async function foto(rotulo) { if (SK.checkpoints && SK.checkpoints.auto) { try { await SK.checkpoints.auto(rotulo); } catch (e) {} } }
  async function aplicar(acao, so) {
    if (!fs().project) throw new Error('Abra um projeto primeiro.');
    const alvos = so ? [so] : fs().list().filter((p) => HTML(p) || CSS(p));
    await foto(acao === 'firmar' ? 'antes de 🔒 Firme' : 'antes de 🔓 Soltar');
    let mexeu = 0;
    for (const p of alvos) {
      const t = fs().read(p); if (t == null) continue;
      let novo = t;
      if (acao === 'soltar' || CSS(p)) novo = soltar(t).t;
      else if (HTML(p)) novo = firmar(t);
      if (novo !== t) { fs().write(p, novo); mexeu++; }
    }
    if (fs().saveNow) await fs().saveNow();
    return mexeu;
  }
  let caixa = null;
  function pintar() {
    if (!caixa) return;
    const P = fs().project;
    if (!P) { caixa.innerHTML = '<p class="muted">Abra um projeto.</p>'; return; }
    const pags = fs().list().filter(HTML);
    const linhas = pags.map((p) => {
      const a = analisar(fs().read(p) || '');
      const sit = a.cb ? '🟢 firme igual ao Caça-Bug (com guarda)' : a.travas.length ? '🔴 TRAVA: ' + a.travas.map(E).join('; ') : a.firmeSemGuarda ? '🟠 firme SEM guarda (pode congelar)' : '🫧 estica (chiclete), mas não trava';
      return '<div style="border-top:1px solid var(--line,#e5e7eb);padding:8px 0"><b>' + E(p) + '</b><div class="small">' + sit + '</div><div class="row wrap" style="margin-top:4px"><button class="btn tiny" data-tl="firmar" data-p="' + E(p) + '">🔒 Firme</button><button class="btn tiny" data-tl="soltar" data-p="' + E(p) + '">🔓 Soltar</button></div></div>';
    }).join('');
    caixa.innerHTML = '<p class="small">Projeto aberto: <b>' + E(P.name) + '</b> — tudo muda <b>direto aqui</b> (sem baixar). Antes tiro um 📸 checkpoint.</p>' +
      '<div class="row wrap"><button class="btn primary" data-tl="firmar">🔒 Firme igual ao Caça-Bug (todas)</button><button class="btn" data-tl="soltar">🔓 Soltar tudo</button><button class="btn" data-tl="ver">🔍 Ver de novo</button></div>' +
      '<p class="muted small" style="margin:6px 0">🔒 = a mesma trava do Caça-Bug + o guarda: se a tela travar, ele solta sozinho e lembra. 🔓 = tira as travas (estica, mas nunca congela). Depois veja no 👁 Preview.</p>' +
      '<div id="tl-st" class="small"></div>' + (linhas || '<p class="muted">Este projeto não tem página HTML.</p>');
  }
  function build(el) {
    caixa = el; pintar();
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-tl]'); if (!b) return;
      if (b.dataset.tl === 'ver') return pintar();
      try { const n = await aplicar(b.dataset.tl, b.dataset.p || null); pintar(); const st = SK.$('#tl-st', el); if (st) st.innerHTML = '✅ ' + (b.dataset.tl === 'firmar' ? '🔒 Firme' : '🔓 Soltar') + ' em ' + n + ' arquivo(s). Se não gostar: 📸 Checkpoints.'; SK.toast('✅ Pronto, direto no projeto (' + n + ' arquivo(s)).', 'ok'); }
      catch (er) { SK.toast(er.message, 'error'); }
    });
  }
  SK.on && SK.on('project-open', () => pintar());
  SK.on && SK.on('fs-change', () => { if (caixa && !caixa.closest('[hidden]')) pintar(); });
  SK.tela = { build, analisar, soltar, firmar, aplicar, pintar };

  // ---------------- 💬 Dúvidas (Um por Um) ----------------
  let q = null;
  SK.duvidas = {
    build(el) {
      el.style.padding = '0';
      el.innerHTML = '<div class="small muted" style="padding:6px 8px">🔁 Um por Um — o chat econômico para tirar dúvidas (separado da 🤖 IA do Mini SK e do Caça-Bug). Vai só o que você escreve; 👁 mostra o que foi.</div>';
      q = document.createElement('iframe'); q.title = 'Um por Um'; q.style.cssText = 'width:100%;height:calc(100vh - 150px);border:0;display:block;background:#fff';
      const h = window.SK_FERR && window.SK_FERR['ferramentas/um-por-um.html'];
      if (h) q.srcdoc = h; else q.src = 'ferramentas/um-por-um.html';
      el.appendChild(q);
    },
  };
})(window.SK);
