/* =========================================================================
   Meu Chat — 81-economico.js (26/12-A) · 🪶 MODO ECONÔMICO
   Ligado: vai para a IA SÓ o que você escreveu em "Instruções" (⚙️) — ou nada —
   e só as últimas mensagens. NADA escondido: sem memória, sem guia, sem jeito,
   sem data, sem contextos. Códigos antigos da conversa vão encurtados.
   📤 mostra EXATAMENTE o que vai na próxima mensagem, com o tamanho.
   ========================================================================= */
(function (MC) {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const ligado = () => MC.pref.get('economico', true) !== false;
  const quantas = () => Math.max(1, +MC.pref.get('ecoMsgs', 4) || 4);
  function sistema(extra) {
    const instr = (MC.pref.get('instrucoes', '') || '').trim();
    return [instr || 'Responda em português do Brasil.', extra || ''].filter(Boolean).join('\n\n');
  }
  // código antigo (não a última mensagem) vai encurtado: a IA não precisa reler tudo de novo
  function encurtar(hist) {
    hist.forEach((m, k) => {
      if (k >= hist.length - 2) return; // as 2 últimas vão inteiras
      m.texto = String(m.texto || '').replace(/```([^\n`]*)\n([\s\S]*?)```/g, (x, l, c) => c.length > 1200 ? '```' + l + '\n' + c.slice(0, 300) + '\n… [código de ' + c.split('\n').length + ' linhas encurtado para economizar — peça de novo se precisar]\n```' : x);
    });
    return hist;
  }
  const tokens = (t) => Math.round(String(t || '').length / 4);
  async function oQueVai() {
    let p = $('#painel-oquevai');
    if (!p) { p = document.createElement('aside'); p.id = 'painel-oquevai'; p.className = 'painel'; p.hidden = true; document.body.appendChild(p);
      p.onclick = (e) => { if (e.target.closest('[data-fechar]')) MC.fecharPaineis(); if (e.target.closest('#eco-salvar')) { MC.pref.set('ecoMsgs', Math.max(1, +$('#eco-n').value || 4)); MC.aviso('🪶 Guardado.', 'ok'); oQueVai(); } }; }
    const eco = ligado();
    let sis = '';
    try { sis = eco ? sistema('') : await MC.memoria.sistema('', '', ''); } catch (e) { sis = '(não consegui montar: ' + e.message + ')'; }
    const n = eco ? quantas() : MC.pref.get('contexto', 16);
    p.innerHTML = '<div class="cab"><b>📤 O que vai para a IA</b><button class="ic" data-fechar>✕</button></div>' +
      '<p class="mudo pequeno">' + (eco ? '🪶 <b>Econômico LIGADO</b>: só isto abaixo + as últimas ' + n + ' mensagens (código antigo encurtado).' : '⚠ <b>Econômico DESLIGADO</b>: vai todo este bloco em CADA mensagem + as últimas ' + n + ' mensagens. Ligue o 🪶 lá embaixo para mandar só o que você escreveu.') + '</p>' +
      '<p><b>Texto fixo (system):</b> ~' + tokens(sis) + ' tokens a cada mensagem</p><pre style="white-space:pre-wrap;word-break:break-word;max-height:45vh;overflow:auto;font-size:.8rem">' + MC.esc(sis) + '</pre>' +
      '<p class="mudo pequeno">Para mudar esse texto (no 🪶): ⚙️ → Instruções. Deixe vazio para ir só "Responda em português do Brasil."</p>' +
      '<div class="linha" style="align-items:center"><span>Mensagens que vão junto no 🪶:</span><input class="campo" id="eco-n" type="number" min="1" max="30" value="' + quantas() + '" style="width:70px"><button class="bt peq primario" id="eco-salvar">💾</button></div>';
    MC.abrirPainel('painel-oquevai');
  }
  document.addEventListener('DOMContentLoaded', () => {
    const c = $('#op-eco'); if (c) { c.checked = ligado(); c.onchange = () => { MC.pref.set('economico', c.checked); MC.aviso(c.checked ? '🪶 Econômico ligado: vai só o que você escreveu + ' + quantas() + ' mensagens.' : 'Econômico desligado: vai memória, guia e o resto junto (gasta mais).', 'ok'); }; }
    const b = $('#bt-oquevai'); if (b) b.onclick = () => oQueVai().catch((e) => MC.aviso('⚠ ' + e.message, 'erro'));
  });
  MC.economico = { ligado, quantas, sistema, encurtar, oQueVai };
})(window.MC);
