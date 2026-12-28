/* 💾 Backup do SK Jurídico (24/12) — guarda e traz TUDO o que o app salva no aparelho
   (conversas, minutas, configurações, plano B…): repositório do GitHub ou arquivo.
   Chaves e tokens NUNCA vão para o GitHub; no arquivo baixado só vão trancados com senha. */
(function () {
  'use strict';
  if (window.__skBackup) return;
  var KT = 'skbk:token', KR = 'skbk:repo', ARQ = 'backup-juridico/backup.json';
  var SEGREDO_NOME = /(api[_-]?key|token|senha|secret|password|chave|_key$|^key$|pat$)/i;
  var SEGREDO_VALOR = /(AIza[0-9A-Za-z_\-]{20,}|AQ\.[0-9A-Za-z_\-]{20,}|sk-[A-Za-z0-9_\-]{16,}|gsk_[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|postgres(ql)?:\/\/[^\s"']+|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;
  function ehSegredo(k, v) { return k === KT || SEGREDO_NOME.test(k) || SEGREDO_VALOR.test(String(v || '')); }

  // ---------- juntar tudo ----------
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); }
  function deb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  async function empacotar(v) { // Blob/ArrayBuffer -> texto, para caber em JSON
    if (v instanceof Blob) return { __blob: b64(await v.arrayBuffer()), tipo: v.type, nome: v.name || null };
    if (v instanceof ArrayBuffer) return { __ab: b64(v) };
    if (ArrayBuffer.isView(v)) return { __u8: b64(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)) };
    if (v instanceof Date) return { __data: v.toISOString() };
    if (Array.isArray(v)) { var o = []; for (var i = 0; i < v.length; i++) o.push(await empacotar(v[i])); return o; }
    if (v && typeof v === 'object') { var r = {}; for (var k in v) r[k] = await empacotar(v[k]); return r; }
    return v;
  }
  function desempacotar(v) {
    if (Array.isArray(v)) return v.map(desempacotar);
    if (v && typeof v === 'object') {
      if (v.__blob != null) { var bl = new Blob([deb64(v.__blob)], { type: v.tipo || '' }); return v.nome ? new File([bl], v.nome, { type: v.tipo || '' }) : bl; }
      if (v.__ab != null) return deb64(v.__ab).buffer;
      if (v.__u8 != null) return deb64(v.__u8);
      if (v.__data != null) return new Date(v.__data);
      var r = {}; for (var k in v) r[k] = desempacotar(v[k]); return r;
    }
    return v;
  }
  function abrir(nome, versao, up) { return new Promise(function (ok, erro) { var q = versao ? indexedDB.open(nome, versao) : indexedDB.open(nome); if (up) q.onupgradeneeded = function () { up(q.result); }; q.onsuccess = function () { ok(q.result); }; q.onerror = function () { erro(q.error); }; q.onblocked = function () { erro(new Error('feche as outras abas do jurídico e tente de novo')); }; }); }
  async function bancos() {
    var lista = indexedDB.databases ? await indexedDB.databases() : [{ name: 'sk-juridico-plano-b' }];
    var out = [];
    for (var d of lista) {
      if (!d.name) continue;
      var db = await abrir(d.name); var lojas = [];
      for (var nome of [].slice.call(db.objectStoreNames)) {
        var tx = db.transaction(nome, 'readonly'), st = tx.objectStore(nome);
        var esquema = { nome: nome, keyPath: st.keyPath, auto: st.autoIncrement, indices: [].slice.call(st.indexNames).map(function (i) { var x = st.index(i); return { nome: i, keyPath: x.keyPath, unique: x.unique, multi: x.multiEntry }; }) };
        var regs = await new Promise(function (ok, erro) { var r = [], c = st.openCursor(); c.onsuccess = function () { var cur = c.result; if (!cur) return ok(r); r.push([cur.primaryKey, cur.value]); cur.continue(); }; c.onerror = function () { erro(c.error); }; });
        var emp = []; for (var x of regs) emp.push([await empacotar(x[0]), await empacotar(x[1])]);
        esquema.regs = emp; lojas.push(esquema);
      }
      out.push({ nome: d.name, versao: db.version, lojas: lojas }); db.close();
    }
    return out;
  }
  async function juntar() {
    var ls = {}, seg = {};
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i), v = localStorage.getItem(k); if (k === KT || k === KR) continue; if (ehSegredo(k, v)) seg[k] = v; else ls[k] = v; }
    return { app: 'SK Jurídico', feito: new Date().toISOString(), localStorage: ls, bancos: await bancos(), segredos: seg };
  }
  async function restaurar(b, segredos) {
    if (!b || b.app !== 'SK Jurídico') throw new Error('este arquivo não é backup do SK Jurídico');
    Object.keys(b.localStorage || {}).forEach(function (k) { localStorage.setItem(k, b.localStorage[k]); });
    Object.keys(segredos || {}).forEach(function (k) { localStorage.setItem(k, segredos[k]); });
    for (var d of b.bancos || []) {
      await new Promise(function (ok) { var q = indexedDB.deleteDatabase(d.nome); q.onsuccess = q.onerror = q.onblocked = function () { ok(); }; });
      var db = await abrir(d.nome, d.versao || 1, function (db) {
        d.lojas.forEach(function (l) { var st = db.createObjectStore(l.nome, l.keyPath != null ? { keyPath: l.keyPath, autoIncrement: l.auto } : { autoIncrement: l.auto }); (l.indices || []).forEach(function (i) { st.createIndex(i.nome, i.keyPath, { unique: i.unique, multiEntry: i.multi }); }); });
      });
      for (var l of d.lojas) {
        await new Promise(function (ok, erro) { var tx = db.transaction(l.nome, 'readwrite'), st = tx.objectStore(l.nome); l.regs.forEach(function (r) { var v = desempacotar(r[1]); if (l.keyPath != null) st.put(v); else st.put(v, desempacotar(r[0])); }); tx.oncomplete = function () { ok(); }; tx.onerror = function () { erro(tx.error); }; });
      }
      db.close();
    }
  }

  // ---------- senha (para as chaves no arquivo) ----------
  async function chaveDe(senha, sal) { var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function trancar(obj, senha) { var sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); var c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, await chaveDe(senha, sal), new TextEncoder().encode(JSON.stringify(obj))); return { sal: b64(sal.buffer), iv: b64(iv.buffer), dados: b64(c) }; }
  async function destrancar(t, senha) { var p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(t.iv) }, await chaveDe(senha, deb64(t.sal)), deb64(t.dados)); return JSON.parse(new TextDecoder().decode(p)); }

  // ---------- GitHub ----------
  function gh(caminho, op) {
    var t = localStorage.getItem(KT); if (!t) return Promise.reject(new Error('cole o token do GitHub primeiro'));
    op = op || {}; op.headers = Object.assign({ Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' }, op.headers || {});
    return fetch('https://api.github.com' + caminho, op).then(function (r) { if (r.status === 404) return null; if (!r.ok) return r.text().then(function (x) { throw new Error('GitHub ' + r.status + ': ' + x.slice(0, 120)); }); return r.json(); });
  }
  // aceita qualquer jeito: "backup 1", "Maikon/backup 1" ou o link — o usuário vem do token; cria PRIVADO se não existir
  async function repo() {
    var v = (localStorage.getItem(KR) || '').trim().replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
    if (!v) throw new Error('escreva um nome para o backup (ex.: backup juridico)');
    var limpa = function (x) { return x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, '-').replace(/[^\w.-]+/g, '').replace(/^-+|-+$/g, ''); };
    var dono = '', nome = v; if (v.indexOf('/') >= 0) { dono = limpa(v.split('/')[0]); nome = v.split('/').slice(1).join('-'); }
    nome = limpa(nome); if (!nome) throw new Error('o nome ficou vazio — use letras e números');
    var eu = await gh('/user'); if (!eu || !eu.login) throw new Error('o token do GitHub não funcionou');
    if (dono && dono.toLowerCase() !== eu.login.toLowerCase()) { var o = await gh('/repos/' + dono + '/' + nome); if (o) { if (!o.private) throw new Error(o.full_name + ' é PÚBLICO: use um privado'); localStorage.setItem(KR, o.full_name); return o.full_name; } }
    var chave = function (x) { return String(x).toLowerCase().replace(/[^a-z0-9]/g, ''); };
    var r = await gh('/repos/' + eu.login + '/' + nome);
    for (var pg = 1; pg <= 4 && !r; pg++) { var l = await gh('/user/repos?per_page=100&sort=updated&page=' + pg) || []; r = l.filter(function (x) { return chave(x.name) === chave(nome); })[0] || null; if (l.length < 100) break; } // já existe com outro jeito de escrever (backup1, Backup_1…)
    if (!r) { r = await gh('/user/repos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nome, private: true, auto_init: true, description: 'Backup do SK Jurídico' }) }); await new Promise(function (ok) { setTimeout(ok, 1500); }); }
    else if (!r.private) throw new Error(r.full_name + ' é PÚBLICO: use um repositório privado');
    var f = (r && r.full_name) || eu.login + '/' + nome; localStorage.setItem(KR, f); return f;
  }
  function utf8b64(s) { return b64(new TextEncoder().encode(s).buffer); }
  async function mandarGitHub() {
    var r = await repo(), b = await juntar(); var n = Object.keys(b.segredos).length; delete b.segredos;
    var txt = JSON.stringify(b); if (txt.length > 45e6) throw new Error('o backup ficou grande demais para o GitHub (' + Math.round(txt.length / 1e6) + ' MB). Use ⬇ Baixar arquivo');
    var atual = await gh('/repos/' + r + '/contents/' + ARQ);
    await gh('/repos/' + r + '/contents/' + ARQ, { method: 'PUT', body: JSON.stringify({ message: 'Backup do SK Jurídico ' + b.feito, content: utf8b64(txt), sha: atual ? atual.sha : undefined }) });
    return 'Mandado para ' + r + ' (' + Math.max(1, Math.round(txt.length / 1024)) + ' KB).' + (n ? ' As ' + n + ' chave(s) NÃO foram (segurança): para levar as chaves, use ⬇ Baixar arquivo com senha.' : '');
  }
  async function trazerGitHub() {
    var r = await repo(), a = await gh('/repos/' + r + '/contents/' + ARQ); if (!a) throw new Error('ainda não há backup em ' + r);
    var txt = a.content ? new TextDecoder().decode(deb64(a.content.replace(/\n/g, ''))) : await (await fetch(a.download_url)).text();
    await restaurar(JSON.parse(txt), null); return 'Trazido de ' + r + '. Vou recarregar a tela.';
  }

  // ---------- arquivo ----------
  function baixar(nome, blob) {
    try { var S = window.SK || (window.parent && window.parent.SK); if (S && S.compartilhar) return S.compartilhar(nome, blob, 'application/json'); } catch (e) {}
    var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000);
  }
  async function baixarArquivo(senha) {
    var b = await juntar(), n = Object.keys(b.segredos).length;
    if (n && senha) b.segredosTrancados = await trancar(b.segredos, senha);
    delete b.segredos;
    baixar('backup-juridico-' + b.feito.slice(0, 10) + '.json', new Blob([JSON.stringify(b)], { type: 'application/json' }));
    return 'Arquivo baixado.' + (n ? (senha ? ' As ' + n + ' chave(s) foram TRANCADAS com a sua senha.' : ' As ' + n + ' chave(s) ficaram de fora (sem senha).') : '');
  }
  async function restaurarArquivo(f, senha) {
    var b = JSON.parse(await f.text()), seg = null;
    if (b.segredosTrancados) { if (!senha) throw new Error('este backup tem chaves trancadas: escreva a senha'); try { seg = await destrancar(b.segredosTrancados, senha); } catch (e) { throw new Error('senha errada'); } }
    await restaurar(b, seg); return 'Restaurado' + (seg ? ' (com as chaves)' : '') + '. Vou recarregar a tela.';
  }

  // ---------- tela ----------
  function painel() {
    var v = document.getElementById('skbk-p'); if (v) { v.remove(); return; }
    var p = document.createElement('div'); p.id = 'skbk-p';
    p.style.cssText = 'position:fixed;left:8px;right:8px;bottom:64px;max-height:78vh;overflow:auto;z-index:2147483600;background:#fff;color:#111827;border:2px solid #16a34a;border-radius:14px;padding:12px;font:15px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.25)';
    var B = 'font:inherit;padding:9px 12px;border:1px solid #d1d5db;border-radius:10px;background:#fff;color:#111827;margin:4px 4px 0 0';
    var I = 'font:inherit;width:100%;padding:9px;border:1px solid #d1d5db;border-radius:10px;margin:4px 0;background:#fff;color:#111827';
    p.innerHTML = '<div style="display:flex;align-items:center"><b style="flex:1">💾 Backup do jurídico</b><button data-a="x" style="' + B + '">✕</button></div>' +
      '<div style="color:#6b7280;font-size:13px">Leva tudo o que o jurídico guarda neste aparelho: conversas, minutas, configurações.</div>' +
      '<p style="margin:10px 0 2px"><b>☁️ Repositório do GitHub (privado)</b></p>' +
      '<input id="skbk-repo" placeholder="nome do backup (ex.: backup juridico) — o resto eu faço" style="' + I + '" value="' + (localStorage.getItem(KR) || '').replace(/"/g, '&quot;') + '">' +
      '<input id="skbk-tok" type="password" placeholder="' + (localStorage.getItem(KT) ? 'token guardado neste aparelho ✔' : 'token do GitHub (fica só neste aparelho)') + '" style="' + I + '">' +
      '<button data-a="up" style="' + B + ';background:#16a34a;color:#fff;border-color:#16a34a">⬆ Mandar para o repositório</button><button data-a="down" style="' + B + '">⬇ Trazer do repositório</button>' +
      '<p style="margin:12px 0 2px"><b>📄 Arquivo</b> <span style="color:#6b7280;font-size:13px">(com senha, leva as chaves trancadas)</span></p>' +
      '<input id="skbk-senha" type="password" placeholder="senha (opcional — só para as chaves)" style="' + I + '">' +
      '<button data-a="baixar" style="' + B + '">⬇ Baixar arquivo</button><label style="' + B + ';display:inline-block">⬆ Restaurar de arquivo<input id="skbk-f" type="file" accept=".json,application/json" hidden></label>' +
      '<div id="skbk-msg" style="margin-top:10px;font-weight:600"></div>';
    document.body.appendChild(p);
    var msg = function (t, ok) { var m = p.querySelector('#skbk-msg'); m.textContent = t; m.style.color = ok === false ? '#dc2626' : '#111827'; };
    function guardar() { var r = p.querySelector('#skbk-repo').value.trim(), t = p.querySelector('#skbk-tok').value.trim(); if (r) localStorage.setItem(KR, r); if (t) { localStorage.setItem(KT, t); p.querySelector('#skbk-tok').value = ''; } }
    function fazer(fn, recarregar) { msg('⏳ Um momento…'); return fn().then(function (t) { msg('✅ ' + t); if (recarregar) setTimeout(function () { location.reload(); }, 1500); }, function (e) { msg('⚠ ' + e.message, false); }); }
    p.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a;
      if (a === 'x') return p.remove();
      guardar();
      if (a === 'up') fazer(mandarGitHub);
      if (a === 'down') { if (confirm('Trazer do repositório SUBSTITUI o que está neste aparelho pelo backup. Continuar?')) fazer(trazerGitHub, true); }
      if (a === 'baixar') fazer(function () { return baixarArquivo(p.querySelector('#skbk-senha').value); });
    });
    p.querySelector('#skbk-f').onchange = function (e) { var f = e.target.files[0]; e.target.value = ''; if (f && confirm('Restaurar SUBSTITUI o que está neste aparelho pelo backup. Continuar?')) fazer(function () { return restaurarArquivo(f, p.querySelector('#skbk-senha').value); }, true); };
  }
  function botao() {
    if (document.getElementById('skbk-b')) return;
    var b = document.createElement('button'); b.id = 'skbk-b'; b.textContent = '💾'; b.title = 'Backup do jurídico (GitHub ou arquivo)';
    b.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:2147483500;width:46px;height:46px;border-radius:50%;border:2px solid #16a34a;background:#fff;font-size:21px;box-shadow:0 2px 10px rgba(0,0,0,.2);opacity:.9';
    b.onclick = painel; document.body.appendChild(b);
  }
  window.__skBackup = { juntar: juntar, restaurar: restaurar, mandarGitHub: mandarGitHub, trazerGitHub: trazerGitHub, baixarArquivo: baixarArquivo, restaurarArquivo: restaurarArquivo };
  if (document.body) botao(); else document.addEventListener('DOMContentLoaded', botao);
})();
