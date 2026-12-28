/* AI Studio — isolado.js (27/12-A) · A IA ISOLADA, igual ao index sozinho.
   O app continua com tudo (receitas, terminal, voz, projeto…), mas para a IA vai SÓ:
     • o seu ⚙️ System prompt;
     • a conversa — e das mensagens ANTIGAS vai só o texto:
         - imagens antigas NÃO vão de novo (só na mensagem em que você anexou);
         - arquivo/código grande antigo (anexo, saída do terminal) vai encurtado.
   Sempre em modo limpo: sem 🧠 memória e sem resumo automático (nem se um backup tentar ligar).
   Importar backup traz SÓ as conversas — as configurações antigas não entram. */
(function () {
  'use strict';
  const FICA_INTEIRO = 4;          // as últimas 4 mensagens vão inteiras
  const GRANDE = 3000;             // bloco de código antigo maior que isso vai encurtado
  function forcarLimpo() { try { const s = STATE.settings; s.modoLimpo = true; s.autoSummarize = false; } catch (e) {} }
  function encurtar(t) {
    return String(t || '').replace(/(Arquivo: [^\n]*\n)?```([^\n]*)\n([\s\S]*?)```/g, (m, cab, lang, dentro) =>
      dentro.length > GRANDE ? (cab || '') + '```' + lang + '\n' + dentro.slice(0, 400) + '\n… (arquivo antigo de ' + dentro.length + ' letras — já foi mandado antes; não reenviado)\n```' : m);
  }
  function ligar() {
    if (typeof MODULE_Context === 'undefined' || typeof STATE === 'undefined') return setTimeout(ligar, 300);
    if (MODULE_Context.__isolado) return;
    const orig = MODULE_Context.build;
    MODULE_Context.build = function (conv, query, webBlock) {
      forcarLimpo();
      const r = orig.apply(this, arguments);
      const n = r.history.length;
      r.history = r.history.map((m, i) => {
        const ultima = i === n - 1, recente = i >= n - FICA_INTEIRO;
        const novo = { role: m.role, content: recente ? m.content : encurtar(m.content) };
        if (ultima && m.images) novo.images = m.images;      // imagem só vai na mensagem em que foi anexada
        return novo;
      });
      return r;
    };
    MODULE_Context.__isolado = true;
    forcarLimpo(); try { MODULE_Storage.saveSoon(); } catch (e) {}
    // backup: só as conversas (a pergunta "importar as configurações?" responde NÃO sozinha)
    const conf = window.confirm.bind(window);
    window.confirm = function (msg) { if (/Importar também as configurações/i.test(String(msg))) { try { MODULE_UI.toast('🔒 Do backup vieram só as conversas — as configurações antigas (com texto escondido) ficaram de fora.', 'success'); } catch (e) {} return false; } return conf(msg); };
  }
  if (document.readyState === 'complete') setTimeout(ligar, 1500); else window.addEventListener('load', () => setTimeout(ligar, 1500));
  window.AIS_isolado = { encurtar };
})();
