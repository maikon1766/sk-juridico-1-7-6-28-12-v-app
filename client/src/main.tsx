import "./lib/apk-nativo";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// ── Interceptor global de fetch — redireciona /api/... para servidor configurado
const _origFetch = window.fetch.bind(window);
(window as any).__skFetchOriginal = _origFetch; // 28/12-R: o "2º caminho" (motor no Termux/PC) usa este, sem passar pelos desvios
window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const serverUrl = (localStorage.getItem("sk_server_url") || "").replace(/\/$/, "");
  // 📥 28/12-S: a importação é SEMPRE lida aqui dentro primeiro (o motor/servidor salvo vira o 2º caminho).
  // Antes, com um endereço de servidor salvo e o servidor fora do ar, caía no leitor velho → erro vermelho.
  {
    const u0 = typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;
    if (/^\/api\/(upload\/)?extract-text(\?|$)/.test(u0)) {
      return import("./lib/extrair-local").then((m) => m.tentarExtrairLocal(u0, init)).then((r) => r || _origFetch(serverUrl ? serverUrl + u0 : input, init));
    }
  }
  if (serverUrl && typeof input === "string" && input.startsWith("/api/")) {
    return _origFetch(serverUrl + input, init);
  }
  if (serverUrl && input instanceof URL && input.pathname.startsWith("/api/")) {
    return _origFetch(serverUrl + input.pathname + input.search, init);
  }
  // 📥 28/12: sem servidor (APK / "abre pelo index"), a IMPORTAÇÃO de arquivos é feita aqui dentro do app
  if (!serverUrl && (import.meta.env.MODE === "index" || location.protocol === "file:" || (window as any).__skApkNativo)) {
    const u = typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;
    if (/\/api\/(upload\/)?extract-text(\?|$)/.test(u)) {
      return import("./lib/extrair-local").then((m) => m.tentarExtrairLocal(u, init)).then((r) => r || _origFetch(input, init));
    }
    // 🎙 mandar áudio no chat: transcreve com a sua chave (Groq grátis ou Gemini)
    if (/\/api\/upload\/transcribe(\?|$)/.test(u)) {
      return import("./lib/extrair-local").then((m) => m.tentarTranscreverLocal(u, init)).then((r) => r || _origFetch(input, init));
    }
    // 🔗 importar por link e 📄 subir modelo Word — sem servidor
    if (/\/api\/import\/url(\?|$)/.test(u)) {
      return import("./lib/extrair-local").then((m) => m.tentarImportarUrlLocal(u, init)).then((r) => r || _origFetch(input, init));
    }
    if (/\/api\/doc-templates\/upload-docx(\?|$)/.test(u)) {
      return import("./lib/extrair-local").then((m) => m.tentarModeloDocxLocal(u, init)).then((r) => r || _origFetch(input, init));
    }
    // 📄 Word montado aqui dentro (no APK não existe o servidor que montava)
    if (/\/api\/export\/word(-with-template)?(\?|$)/.test(u)) {
      return import("./lib/word-local").then((m) => m.tentarWordLocal(u, init)).then((r) => r || _origFetch(input, init));
    }
  }
  return _origFetch(input, init);
};

// 28/10: ir para outra tela funcionando nos dois modos (servidor ou "abre pelo index")
(window as any).__ir = (h: string) => { if (import.meta.env.MODE === "index" || location.protocol === "file:") location.hash = "#" + h; else location.href = h; };

// 28/10: no modo "abre pelo index", os links comuns (<a href="/painel">) viram #/painel
if (import.meta.env.MODE === "index" || location.protocol === "file:") {
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement | null)?.closest?.("a") as HTMLAnchorElement | null;
    const h = a?.getAttribute("href") || "";
    if (a && h.startsWith("/") && !h.startsWith("//") && !h.startsWith("/api/") && !a.target) { e.preventDefault(); location.hash = "#" + h; }
  }, true);
}

createRoot(document.getElementById("root")!).render(<App />);
