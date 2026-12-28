/* =========================================================================
   Mini SK JS — 97i-resultado.js (26/12)
   O que uma ferramenta gera NÃO baixa sozinho (não enche o celular, não fica repetido).
   Pergunta para onde vai:
     📁 Pôr no projeto aberto  — o arquivo entra na árvore (o .zip vira um projeto novo, já aberto)
     💬 Mandar para Dúvidas    — vai para a caixa do Um por Um (aba 💬 Dúvidas)
     ⬇ Baixar no celular       — só se você quiser
   ========================================================================= */
(function (SK) {
  'use strict';
  const E = (s) => SK.esc(String(s == null ? '' : s));
  async function porNoProjeto(nome, blob) {
    const u8 = new Uint8Array(await blob.arrayBuffer());
    if (/\.(zip|tar|tgz|gz)$/i.test(nome) && SK.zip.tipoPorBytes(u8)) {
      await SK.zip.readAny(u8, nome);
      await SK.fs.create(SK.zip.nomeSemExt(nome), {});
      const r = await SK.fs.importFiles([new File([u8], nome)], '');
      await SK.fs.saveNow();
      return '📁 Virou o projeto "' + SK.fs.project.name + '" (' + r.count + ' arquivos), já aberto.';
    }
    if (!SK.fs.project) throw new Error('Abra um projeto primeiro.');
    let caminho = nome, n = 1; while (SK.fs.get(caminho)) caminho = nome.replace(/(\.\w+)?$/, '-' + (++n) + '$1');
    SK.fs.writeRecord(caminho, SK.fs.recordFromBytes(caminho, u8)); await SK.fs.saveNow();
    return '📁 "' + caminho + '" entrou no projeto "' + SK.fs.project.name + '".';
  }
  async function paraDuvidas(nome, blob) {
    SK.app.openSide('duv');
    let q = null; for (let i = 0; i < 40 && !q; i++) { q = document.querySelector('#side [data-side="duv"] iframe'); if (!q) await new Promise((r) => setTimeout(r, 150)); }
    if (!q) throw new Error('A aba 💬 Dúvidas não abriu.');
    let inp = null;
    for (let i = 0; i < 80 && !inp; i++) { try { const d = q.contentWindow.document; if (q.contentWindow.U && q.contentWindow.U.abrirAba) q.contentWindow.U.abrirAba('ia'); inp = d.getElementById('ia-cel'); } catch (e) {} if (!inp) await new Promise((r) => setTimeout(r, 150)); }
    if (!inp) throw new Error('O Um por Um não respondeu.');
    const w = q.contentWindow, dt = new w.DataTransfer(); dt.items.add(new w.File([await blob.arrayBuffer()], nome, { type: blob.type || '' }));
    inp.files = dt.files; inp.dispatchEvent(new w.Event('change', { bubbles: true }));
    return '💬 "' + nome + '" foi para a caixa do Um por Um. Escreva a pergunta e mande.';
  }
  SK.ferrResultado = function (nome, blob) {
    const w = document.createElement('div');
    w.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    w.innerHTML = '<div style="background:#fff;color:#111827;border-radius:14px;padding:16px;max-width:420px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.3)">' +
      '<b>A ferramenta gerou "' + E(nome) + '"</b><div style="color:#6b7280;font-size:14px;margin:4px 0 12px">' + SK.bytes(blob.size) + ' — para onde vai?</div>' +
      '<div style="display:grid;gap:8px"><button class="btn primary" data-r="proj">📁 Pôr no projeto aberto</button><button class="btn" data-r="duv">💬 Mandar para Dúvidas (Um por Um)</button><button class="btn" data-r="bx">⬇ Baixar no celular</button><button class="btn" data-r="x">Fechar</button></div></div>';
    document.body.appendChild(w);
    w.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-r]'); if (!b && e.target !== w) return; w.remove(); const v = b ? b.dataset.r : 'x';
      try {
        if (v === 'proj') SK.toast('✅ ' + await porNoProjeto(nome, blob), 'ok', 6000);
        else if (v === 'duv') SK.toast('✅ ' + await paraDuvidas(nome, blob), 'ok', 6000);
        else if (v === 'bx') { if (SK.compartilhar) SK.compartilhar(nome, blob, blob.type || 'application/octet-stream'); else SK.download(nome, blob); }
      } catch (er) { SK.toast('❌ ' + er.message, 'error'); }
    });
  };
})(window.SK);
