// 📶 APK (Capacitor): as ferramentas HTML abrem numa janelinha (iframe) dentro do jurídico.
// Com o CapacitorHttp ligado, o Capacitor troca o fetch delas por uma ponte nativa que devolve a
// resposta para a tela PRINCIPAL — a janelinha fica esperando para sempre (IA "não responde", parece CORS).
// Este script põe, no começo de cada HTML das ferramentas, a volta do fetch/XHR original do navegador.
// No navegador e no PC não muda nada (lá o CapacitorWebFetch não existe).
const fs = require('fs'), path = require('path');
const RAIZ = process.argv[2] || 'client/public/ferramentas';
const TAG = '<script data-sk="fetch-original">try{if(window.CapacitorWebFetch){window.fetch=window.CapacitorWebFetch}var X=window.CapacitorWebXMLHttpRequest;if(X&&X.fullObject){window.XMLHttpRequest=X.fullObject;var P=X.fullObject.prototype;["abort","open","send","setRequestHeader","getAllResponseHeaders","getResponseHeader"].forEach(function(k){if(X[k])P[k]=X[k]})}}catch(e){}</script>';
let n = 0, ja = 0;
(function andar(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (f.name !== 'node_modules') andar(p); continue; }
    if (!/\.html?$/i.test(f.name)) continue;
    let s = fs.readFileSync(p, 'utf8');
    if (s.includes('data-sk="fetch-original"')) { ja++; continue; }
    if (/<head[^>]*>/i.test(s)) s = s.replace(/<head[^>]*>/i, (m) => m + TAG);
    else if (/<html[^>]*>/i.test(s)) s = s.replace(/<html[^>]*>/i, (m) => m + TAG);
    else s = TAG + s;
    fs.writeFileSync(p, s); n++;
  }
})(RAIZ);
console.log('📶 fetch original nas ferramentas: ' + n + ' HTML (já tinham: ' + ja + ')');
