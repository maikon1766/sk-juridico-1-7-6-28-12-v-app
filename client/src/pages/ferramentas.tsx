import { useRef, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * 🧰 Ferramentas — páginas HTML que funcionam sozinhas, abertas DENTRO do jurídico
 * (igual à Auditoria). Para colocar uma nova: copie o .html para client/public/ferramentas/
 * e acrescente uma linha na lista abaixo.
 */
export const FERRAMENTAS: { id: string; arquivo: string; rota?: string; icone: string; nome: string; descricao: string }[] = [
  { id: "meu-chat", arquivo: "meu-chat/index.html", icone: "💬", nome: "Meu Chat (chat profissional)", descricao: "O chat completo, versão 26/12-B (🧪 playground igual ao do mini jurídico; 🪶 econômico; reconhece todos os formatos; 📒 receitas): ☁️ repositório (puxar, ver o arquivo inteiro sem gastar IA, mandar backup), conversas salvas, ⌨️ terminal mínimo, ▶ rodar o código da IA, voz. Uma cópia só (não pesa)." },
  { id: "ai-studio", arquivo: "ai-studio/index.html", icone: "⚡", nome: "AI Studio (27/12-A — IA isolada)", descricao: "Chat econômico com receitas e ferramentas. A IA recebe SÓ o seu System prompt e a conversa (sem memória, resumo, pacotes, imagens antigas reenviadas); backup traz só as conversas." },
  { id: "mini-sk", arquivo: "mini-sk/index.html", icone: "🧑‍💻", nome: "Mini SK JS 28/12-C (editor)", descricao: "💬 Chat livre que olha o código do projeto, com a IA que você escolher; 🪶 Leve que enxerga e faz: a IA vê a árvore e sabe criar projeto do zero (Aplicar), ver arquivo/pasta/projeto (LER:), rodar no terminal (RODAR:) e montar banco; ~3,4 mil letras por pergunta (antes ~71 mil); sem guia. O Mini SK refeito do jeito do Caça-Bug: nada em HTML (ferramentas em JS), sem o 🧭 Guia (mais barato), o que as ferramentas geram vai para o projeto (não baixa), 💬 Dúvidas com o Um por Um, 📱 Tela e 🧩 Modularizar." },
  { id: "laboratorio-sk", arquivo: "laboratorio-sk/index.html", icone: "🔬", nome: "Laboratório SK (recebe projetos)", descricao: "NOVO 26/12: 11 ferramentas do Haiku e do Claude (Validador, Iara, Debug Visual, Dashboard, Faxina SK, PWA Builder, Prints…) — use 📥 Mandar. Laboratório 2 (o do Claude 4.6), Caça-Bug, Montador Universal, Monta Projeto, Backup do PC, Faxina, Raio-X… Botão 📥 Mandar entrega o projeto à ferramenta. No PC, com o terminal do computador." },
  { id: "validador-api", arquivo: "laboratorio-sk/ferramentas/validador-api.html", icone: "✅", nome: "Validador + Testador de API (Haiku)", descricao: "O do Haiku: valida o código, acha TODAS as APIs (até as de fora) e testa uma por uma, com proxies em cascata." },
  { id: "iara-mapeador", arquivo: "laboratorio-sk/ferramentas/iara-mapeador.html", icone: "🗺", nome: "Iara 2.0 — Mapa do Projeto (Haiku)", descricao: "Árvore, relações, dependências, APIs, banco e alertas, com relatório." },
  { id: "chat-leve", arquivo: "laboratorio-sk/ferramentas/chat-leve.html", icone: "💬", nome: "Chat Leve", descricao: "Chat simples e econômico: voz (🗣 Francisco), conversar falando, prontos, terminal, arquivos do projeto sem gastar IA, backup." },
  { id: "um-por-um", arquivo: "um-por-um/index.html", icone: "🔧", nome: "SK Um por Um (24/12-T)", descricao: "Chat leve e econômico com projeto, terminal e ☁️ salvar sozinho. Novo: 📎 arquivo e imagem do celular na conversa, ⬇/📤 em cada código, 📤 Repositório e 👁 O que foi enviado." },
  { id: "testador-apis-lab", arquivo: "laboratorio-sk/ferramentas/testador-apis.html", icone: "🧪", nome: "Testador de APIs", descricao: "Importa o projeto, acha as rotas e as chamadas, testa no servidor ou na caixa de areia e faz o relatório." },
  { id: "testar-ia", arquivo: "laboratorio-sk/ferramentas/testar-ia.html", icone: "🧪", nome: "Testar IA (econômico)", descricao: "Prompt pronto, manda e pronto. Conversa livre e ⭐ seus prontos guardados. Chave AIza ou AQ." },
  { id: "meu-caminho", arquivo: "laboratorio-sk/ferramentas/meu-caminho.html", icone: "🌱", nome: "Meu Caminho", descricao: "Hoje, diário, roteiro, consultas e conversa: 💛 Apoio, 💬 Livre e ⚖️ Direito." },
  { id: "caca-bug", arquivo: "cacabug/index.html", icone: "🐞", nome: "Caça-Bug 2.53 — tudo de código num lugar só", descricao: "2.53: 🗺 SK Mapa 28/12-J dentro, recebendo o projeto. Os 13 códigos do Haiku e do Claude recebem o projeto; 📥 Arquivo em qualquer ferramenta; o que uma ferramenta gera vai para o 💬 chat, para outra ferramenta ou baixa (você escolhe). Chats: 🔁 Um por Um 24/12-T e ⚡ AI Studio (receitas), com 📎 Do celular para mandar print." },
  { id: "sk-mapa", arquivo: "sk-mapa.html", icone: "🗺", nome: "SK Mapa (28/12-J)", descricao: "🖼 Desenho de volta, aberto em cima; 🗺 Mapa em lista que cabe no celular; ♻️ restaurar abre a conversa que voltou; 📖 Explicar o ambiente (resumo curto que outra IA entende); 💾 salvar os códigos que a IA escreve no chat (▶ rodar, ✨ Criar). 💻 Terminal do PC/Termux com os pacotes do Um por Um (⚡ prontos, 🧰 verificar/instalar, 📤 levar projeto, 🤖 mostrar à IA, 👁 portas). 💾 Backup completo (e ☁️ automático no GitHub) para não perder conversas; ⌨ terminal SK sem Termux; 🧭 guia liga/desliga; 🌳 criar em vários arquivos; 📄 MD → página. Importa o projeto (zip, pasta ou GitHub) e desenha o mapa + plano de funções. IA econômica de qualquer chave (🔑 reconhece sozinha), 🎤 falar, 🗣 voz Francisco, 💬 conversa que não some, 🧵 fio da meada, ✨ criar do zero (HTML único com prévia)." },
  { id: "montador", arquivo: "montador-universal.html", icone: "🧩", nome: "Montador Universal", descricao: "Abre qualquer arquivo (PDF, Word, Excel…) e cria modelos de regras por linha." },
  { id: "colador", arquivo: "colador.html", icone: "🔗", nome: "Colador de Links", descricao: "Guarda e abre os links das suas versões e projetos, com dois visores e exportar em MD." },
  { id: "ollama", arquivo: "../ollama.html", icone: "🦙", nome: "Ollama — IA grátis", descricao: "Liga e escolhe a IA que roda no próprio computador ou celular." },
  { id: "extrator-juridico", arquivo: "mini-juridico/ferramentas/extrator-juridico.html", icone: "🔎", nome: "Extrator Jurídico", descricao: "Tira do processo (PDF) as partes, datas, valores e o que importa para a petição." },
  { id: "extrator-sites", arquivo: "mini-juridico/ferramentas/extrator.html", icone: "🌐", nome: "Extrator de Sites", descricao: "Puxa o texto e os scripts de um site (STJ, TJMG, INSS…)." },
  { id: "laboratorio", arquivo: "laboratorio.html", icone: "🧪", nome: "Laboratório HTML", descricao: "Abre, testa e mexe em códigos e projetos HTML (o laboratório antigo, de volta)." },
  { id: "juntador", arquivo: "juntador.html", icone: "📎", nome: "Juntador de Arquivos", descricao: "Junta vários arquivos num só." },
  { id: "organizador", arquivo: "organizador.html", icone: "🗂", nome: "Organizador de Documentos", descricao: "Organiza documentos por regras." },
  { id: "colecionador-receitas", arquivo: "colecionador-receitas.html", icone: "📜", nome: "Colecionador de Receitas", descricao: "Junta os scripts que as IAs fazem, tira os repetidos e baixa o pacote para o AI Studio → 📜 Receitas." },
  { id: "colecionador", arquivo: "colecionador.html", icone: "📚", nome: "Colecionador de Comandos", descricao: "Guarda os seus comandos (Termux, PC) e arquivos de script." },
  { id: "conversor-backups", arquivo: "conversor-backups.html", icone: "📚", nome: "Conversor de Backups → Página", descricao: "TSX, XML, JSON, MD, TXT viram páginas de leitura (conversas em balões), uma por arquivo, em partes de ~2 MB, com ZIP." },
  { id: "teste-ia-apk", arquivo: "teste-ia-apk.html", icone: "🧪", nome: "Teste da IA no APK", descricao: "Testa se a sua chave (Gemini, Groq, Claude…) responde aqui dentro, antes de montar outro APK." },
  { id: "verificador", arquivo: "verificador-citacoes.html", icone: "🔎", nome: "Verificador de Citações", descricao: "Marca julgado inventado no texto da IA e dá os links para conferir." },
  { id: "comparador-versoes", arquivo: "comparador-versoes.html", icone: "🔎", nome: "Comparador de Versões", descricao: "Escolha a pasta Download: diz qual versão usar de cada app, se o APK responde sem motor, e o que pode apagar (só move)." },
  { id: "testador-apis", arquivo: "testador-apis.html", icone: "🚪", nome: "Porteiro — Raio-X e Testador de APIs", descricao: "Joga o projeto inteiro: acha as rotas e testa TODAS (até a IA), pelo porteiro do próprio projeto ou pelo servidor." },
  { id: "virar-app", arquivo: "virar-app.html", icone: "📲", nome: "Virar App (o que funciona)", descricao: "A versão que funciona no seu celular: página HTML → app instalável." },
  { id: "montador-receita", arquivo: "montador-receita.html", icone: "🧾", nome: "Montador de Receita", descricao: "Importa QUALQUER projeto, reconhece cada HTML, faz a receita (receita.json + montar.py) e monta o app pronto: cada ferramenta em JS, todas recebem o projeto e passam o resultado uma para a outra." },
  { id: "kit-receitas", arquivo: "kit-receitas.html", icone: "🧰", nome: "Kit de Receitas (conversores)", descricao: "43 receitas para o Termux e o PC: MD, HTML, JS, JSON, Word, PDF, Excel e imagens — com instalador do celular e do computador e o kit para o AI Studio." },
  { id: "montador-sk", arquivo: "montador-sk.html", icone: "🧩", nome: "Montador SK", descricao: "Relatório do que trava/estica, testar consertos com voltar atrás e montar as páginas HTML em JS com a 🔗 Ponte." },
  { id: "calculadora", arquivo: "calculadora-sentenca.html", icone: "🧮", nome: "Calculadora da Sentença", descricao: "Conta mês a mês pelos critérios da sentença (Banco Central + tabela do TJMG) e calcula os honorários por cada base, com parecer, planilha e PDF." },
  { id: "comparador", arquivo: "", rota: "/comparador", icone: "⚖️", nome: "Comparador", descricao: "Compara dois textos e mostra o que mudou (tela própria do jurídico)." },
];

const base = () => (import.meta.env.BASE_URL || "/");

function Topo({ titulo, voltar, children }: { titulo: string; voltar: string; children?: any }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 border-b bg-background">
      <Link href={voltar}>
        <Button size="icon" variant="ghost" aria-label="Voltar"><ArrowLeft className="w-4 h-4" /></Button>
      </Link>
      <span className="text-sm font-medium flex-1 min-w-0 truncate">{titulo}</span>
      {children}
    </div>
  );
}

export function FerramentasLista() {
  return (
    <div className="min-h-screen bg-background">
      <Topo titulo="🧰 Ferramentas" voltar="/" />
      <div className="p-4 grid gap-3 sm:grid-cols-2 max-w-3xl mx-auto">
        {FERRAMENTAS.map((f) => (
          <Link key={f.id} href={f.rota || ("/ferramenta/" + f.id)} className="block rounded-xl border p-4 hover:bg-muted transition-colors" data-testid={"ferramenta-" + f.id}>
            <div className="text-lg font-semibold">{f.icone} {f.nome}</div>
            <div className="text-sm text-muted-foreground mt-1">{f.descricao}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}

// 24/12-F: 📥 Mandar (igual o Laboratório) — entrega QUALQUER arquivo (zip, PDF, docx…) à ferramenta aberta:
// pelo __hub/__receber dela, ou no campo de "abrir arquivo" que ela tiver, ou na área de soltar arquivo.
function entregar(frame: HTMLIFrameElement | null, fs: File[]): string {
  let w: any, d: Document;
  try { w = frame && frame.contentWindow; d = w.document; void d.body; } catch { return "⚠ Não deu para entregar (a ferramenta abriu de outro endereço). Use o botão de abrir arquivo dela."; }
  if (!d || !d.body) return "⏳ A ferramenta ainda está abrindo. Tente de novo.";
  if (w.__hub && typeof w.__hub.abrir === "function") { fs.forEach((x) => w.__hub.abrir(x)); return "📥 " + fs.length + " arquivo(s) entregue(s)."; }
  if (typeof w.__receber === "function") { fs.forEach((x) => w.__receber(x)); return "📥 " + fs.length + " arquivo(s) entregue(s)."; }
  const ext = (fs[0].name.split(".").pop() || "").toLowerCase();
  const nota = (i: HTMLInputElement) => { let p = 0; const a = (i.accept || "").toLowerCase(); if ((i as any).webkitdirectory) p -= 5; if (!a || a.includes("*")) p += 1; if (a.includes("." + ext)) p += 5; if (ext === "zip" && a.includes("zip")) p += 3; if (i.multiple && fs.length > 1) p += 1; if (i.offsetParent || i.closest("label")) p += 1; return p; };
  const ins = Array.from(d.querySelectorAll("input[type=file]")) as HTMLInputElement[];
  ins.sort((a, b) => nota(b) - nota(a));
  if (ins.length) { const i = ins[0], dt = new w.DataTransfer(); (i.multiple ? fs : fs.slice(0, 1)).forEach((x) => dt.items.add(x)); i.files = dt.files; i.dispatchEvent(new w.Event("input", { bubbles: true })); i.dispatchEvent(new w.Event("change", { bubbles: true })); return "📥 " + fs.length + " arquivo(s) entregue(s) a esta ferramenta."; }
  const alvo = d.querySelector("[class*=drop],[id*=drop],[class*=solta],[id*=solta],[class*=arrast],[id*=arrast]");
  if (alvo) { const dt = new w.DataTransfer(); fs.forEach((x) => dt.items.add(x)); alvo.dispatchEvent(new w.DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt })); return "📥 Entregue (soltei o arquivo na área dela)."; }
  if (d.querySelector("iframe")) return "⚠ Esta ferramenta tem outra tela dentro: abra a parte que recebe o arquivo e toque 📥 de novo.";
  return "⚠ Esta tela não tem lugar para receber arquivo. Abra a parte de importar dela e toque 📥 de novo.";
}

export function FerramentaAberta() {
  const { id } = useParams<{ id: string }>();
  const quadro = useRef<HTMLIFrameElement | null>(null);
  const campo = useRef<HTMLInputElement | null>(null);
  const [aviso, setAviso] = useState("");
  const f = FERRAMENTAS.find((x) => x.id === id);
  if (!f) return <div className="p-6">Ferramenta não encontrada. <Link href="/ferramentas" className="underline">Voltar</Link></div>;
  const src = base() + "ferramentas/" + f.arquivo;
  return (
    <div className="h-screen flex flex-col">
      <Topo titulo={f.icone + " " + f.nome} voltar="/ferramentas">
        <Button size="sm" variant="outline" onClick={() => campo.current && campo.current.click()} title="Mandar arquivo ou projeto (zip, PDF…) para esta ferramenta" data-testid="button-mandar-ferramenta">📥 Mandar</Button>
        <input ref={campo} type="file" multiple hidden onChange={(e) => { const fs = Array.from(e.target.files || []); e.target.value = ""; if (!fs.length) return; setAviso(entregar(quadro.current, fs)); setTimeout(() => setAviso(""), 7000); }} />
      </Topo>
      {aviso && <div className="px-3 py-1.5 text-sm border-b bg-muted" data-testid="aviso-mandar">{aviso}</div>}
      <iframe ref={quadro} src={src} className="flex-1 w-full border-0" title={f.nome}
        allow="microphone; camera; clipboard-read; clipboard-write; fullscreen; autoplay"
        data-testid={"iframe-" + f.id} />
    </div>
  );
}
