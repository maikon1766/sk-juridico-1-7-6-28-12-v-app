// 📱 28/12 — SÓ DENTRO DO APK (Capacitor). No navegador e no PC este arquivo não faz nada.
// O navegador interno do APK (WebView) NÃO sabe: baixar arquivo, falar (TTS) nem ouvir (ditado).
// Aqui a gente liga essas três coisas pelo próprio Android, para o app inteiro de uma vez:
//   ⬇ baixar  → salva em Documentos/SK-Juridico e abre o "compartilhar" (Drive, WhatsApp, Arquivos…)
//   🔊 falar  → voz do Android (a que você escolhe em Configurações → Texto para fala; ex.: pt-br-x-pte)
//   🎤 ouvir  → ditado do Google pelo Android
import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { SpeechRecognition as Ditado } from "@capgo/capacitor-speech-recognition";

const w = window as any;
const nativo = (() => { try { return Capacitor.isNativePlatform(); } catch { return false; } })();

function aviso(t: string) {
  try {
    const d = document.createElement("div");
    d.textContent = t;
    d.style.cssText = "position:fixed;left:12px;right:12px;bottom:18px;z-index:2147483647;background:#111827;color:#fff;padding:12px 14px;border-radius:12px;font:15px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)";
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 4500);
  } catch {}
}

function base64(b: Blob): Promise<string> {
  return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(",")[1] || ""); f.onerror = () => no(f.error); f.readAsDataURL(b); });
}

// ⬇ salva e abre o compartilhar
export async function salvarArquivo(blob: Blob, nome: string) {
  const limpo = (nome || "arquivo").replace(/[\\/:*?"<>|]+/g, "_");
  const data = await base64(blob);
  let onde = "";
  try { await Filesystem.writeFile({ path: "SK-Juridico/" + limpo, data, directory: Directory.Documents, recursive: true }); onde = "Documentos/SK-Juridico/" + limpo; } catch {}
  const c = await Filesystem.writeFile({ path: limpo, data, directory: Directory.Cache, recursive: true });
  aviso(onde ? "✅ Salvo em " + onde : "✅ Arquivo pronto — escolha onde salvar");
  try { await Share.share({ title: limpo, files: [c.uri], dialogTitle: "Salvar ou enviar " + limpo }); } catch { /* fechou o compartilhar: tudo bem */ }
}

function ehDownload(a: HTMLAnchorElement | null) {
  return !!a && a.hasAttribute("download") && /^(blob:|data:)/.test(a.href || "");
}
function baixarDoLink(a: HTMLAnchorElement) {
  const nome = a.getAttribute("download") || "arquivo";
  fetch(a.href).then((r) => r.blob()).then((b) => salvarArquivo(b, nome)).catch((e) => aviso("❌ Não consegui salvar: " + (e?.message || e)));
}

if (nativo) {
  // ⬇ todo "baixar" do app (Word, CSV, JSON, TXT…) passa por aqui
  const cliqueOriginal = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    if (ehDownload(this)) { baixarDoLink(this); return; }
    return cliqueOriginal.call(this);
  };
  document.addEventListener("click", (e) => {
    const a = (e.target as Element | null)?.closest?.("a[download]") as HTMLAnchorElement | null;
    if (ehDownload(a)) { e.preventDefault(); baixarDoLink(a!); }
  }, true);

  // 🔊 voz: o app continua chamando speechSynthesis; aqui ele fala pelo Android
  class Fala {
    text: string; lang = "pt-BR"; rate = 1; pitch = 1; volume = 1; voice: any = null;
    onstart: any = null; onend: any = null; onerror: any = null; onboundary: any = null; onpause: any = null; onresume: any = null; onmark: any = null;
    constructor(t?: string) { this.text = t || ""; }
    addEventListener(n: string, f: any) { (this as any)["on" + n] = f; }
    removeEventListener(n: string) { (this as any)["on" + n] = null; }
  }
  if (!w.SpeechSynthesisUtterance) w.SpeechSynthesisUtterance = Fala;
  let falando = 0;
  const voz = {
    get speaking() { return falando > 0; }, pending: false, paused: false, onvoiceschanged: null as any,
    getVoices: () => [] as any[],
    speak(u: any) {
      falando++;
      try { u.onstart && u.onstart({}); } catch {}
      TextToSpeech.speak({ text: String(u.text || ""), lang: u.lang || "pt-BR", rate: Math.min(2, Math.max(0.5, u.rate || 1)), pitch: u.pitch || 1, volume: u.volume ?? 1, category: "playback", queueStrategy: 1 } as any)
        .then(() => { falando = Math.max(0, falando - 1); try { u.onend && u.onend({}); } catch {} })
        .catch((e: any) => { falando = Math.max(0, falando - 1); try { u.onerror && u.onerror({ error: String(e?.message || e) }); } catch {} });
    },
    cancel() { falando = 0; TextToSpeech.stop().catch(() => {}); },
    pause() {}, resume() {},
    addEventListener() {}, removeEventListener() {},
  };
  try { Object.defineProperty(window, "speechSynthesis", { value: voz, configurable: true, writable: true }); } catch { w.speechSynthesis = voz; }

  // 🎤 ditado: o app continua usando SpeechRecognition; aqui ele ouve pelo Android
  class Ouvido {
    lang = "pt-BR"; continuous = false; interimResults = false; maxAlternatives = 1;
    onstart: any = null; onresult: any = null; onerror: any = null; onend: any = null; onspeechend: any = null; onaudioend: any = null; onnomatch: any = null;
    addEventListener(n: string, f: any) { (this as any)["on" + n] = f; }
    removeEventListener(n: string) { (this as any)["on" + n] = null; }
    static ativo = false;
    static vezes: number[] = [];
    async start() {
      // 28/12-P: se a janela do Google já está aberta, ignora o 2º "ligar" (antes: erro → religa → erro… em laço)
      if (Ouvido.ativo) return;
      // trava final: mais de 4 "ligar" em 15 segundos = laço → recusa por 15 s (o contador do 🐞 não dispara mais)
      const agora = Date.now(); Ouvido.vezes = Ouvido.vezes.filter((x) => agora - x < 15000); Ouvido.vezes.push(agora);
      if (Ouvido.vezes.length > 4) { try { this.onerror && this.onerror({ error: "aborted", message: "muitas tentativas" }); } catch {} setTimeout(() => { try { this.onend && this.onend({}); } catch {} }, 0); return; }
      Ouvido.ativo = true;
      try {
        try { await (Ditado as any).requestPermissions(); } catch {}
        try { this.onstart && this.onstart({}); } catch {}
        const r: any = await (Ditado as any).start({ language: this.lang || "pt-BR", maxResults: 1, partialResults: false, popup: true, prompt: "Pode falar…" });
        const t = (r && r.matches && r.matches[0]) || "";
        if (t) { const alt: any = [{ transcript: t, confidence: 1 }]; alt.isFinal = true; try { this.onresult && this.onresult({ resultIndex: 0, results: [alt] }); } catch {} }
        else { try { this.onnomatch && this.onnomatch({}); } catch {} }
      } catch (e: any) {
        const m = String(e?.message || e);
        try { this.onerror && this.onerror({ error: /permiss|denied|not.?allowed/i.test(m) ? "not-allowed" : "no-speech", message: m }); } catch {}
      } finally {
        Ouvido.ativo = false;
        try { this.onend && this.onend({}); } catch {}
      }
    }
    stop() { (Ditado as any).stop?.().catch?.(() => {}); }
    abort() { this.stop(); }
  }
  w.SpeechRecognition = Ouvido;
  w.webkitSpeechRecognition = Ouvido;
  w.__skApkNativo = true;
}
