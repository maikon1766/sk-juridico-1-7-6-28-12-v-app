// ⚖️ 28/12: o APK (sem servidor) usa o plano-b.js, que tinha uma CÓPIA ANTIGA das regras da IA
// ("cite doutrina", "mínimo 15 páginas", "use todas as ementas") — por isso a IA inventava e enrolava no APK.
// Este script copia as regras ATUAIS do servidor (server/routes/ai.ts) para o plano-b.js. Roda sozinho na montagem.
const fs = require('fs');
const AI = process.argv[2] || 'server/routes/ai.ts', PB = process.argv[3] || 'client/public/plano-b.js';
const s = fs.readFileSync(AI, 'utf8');
function literal(nomeInicio) {
  const i = s.indexOf(nomeInicio); if (i < 0) throw new Error('não achei ' + nomeInicio);
  return i + nomeInicio.length;
}
// SYSTEM_PROMPT_BASE = `...`;
let a = literal('const SYSTEM_PROMPT_BASE = `'); let b = s.indexOf('`;', a);
const sys = s.slice(a, b);
if (/\$\{/.test(sys)) throw new Error('SYSTEM_PROMPT_BASE tem ${...}: não dá para copiar sozinho');
// ACTION_PROMPTS = { ... };
a = literal('const ACTION_PROMPTS: Record<string, string> = '); b = s.indexOf('\n};', a) + 2;
const act = (new Function('return ' + s.slice(a, b)))();
// rótulos de esforço
a = literal('const effortLabels: Record<number, string> = '); b = s.indexOf('\n    };', a) + 6;
const esf = (new Function('return ' + s.slice(a, b)))();
let pb = fs.readFileSync(PB, 'utf8');
const novo = 'var PROMPTS = ' + JSON.stringify({ sys, act }) + ';\n';
if (!/var PROMPTS = \{[\s\S]*?\};\n/.test(pb)) throw new Error('não achei o PROMPTS no plano-b.js');
pb = pb.replace(/var PROMPTS = \{[\s\S]*?\};\n/, () => novo);
pb = pb.replace(/var ESFORCO = \{[^\n]*\};/, () => 'var ESFORCO = ' + JSON.stringify(esf) + ';');
fs.writeFileSync(PB, pb);
console.log('⚖️ Regras da IA copiadas do servidor para o plano B: sistema ' + sys.length + ' letras, ' + Object.keys(act).length + ' ações');
