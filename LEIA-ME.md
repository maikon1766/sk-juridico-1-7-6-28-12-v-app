# ⚖️ SK Jurídico 1.7.6 — 15/11: 🧰 Ferramentas dentro dele · 💬 Meu Chat · 🔗 Links fixos · chave de qualquer IA

> **28/12-V — ⬅ voltar sem fechar + 🔑 Chat com a sua chave:** o botão voltar do Android agora usa o jeito novo (OnBackPressedDispatcher) — nos Androids 13+/16 o jeito antigo era ignorado e o app FECHAVA; agora volta a página e, na primeira tela, o app vai para o fundo (não fecha). 💬 O Chat usa sozinho a chave que você já salvou no jurídico (não abre mais a tela de chave vazia).

> **28/12-U — 💬 Chat (o Chat Leve) no lugar do Estúdio:** botão azul "💬 Chat" na tela principal: conversa simples, voz 🔇/🔊 (aparelho ou Francisco), 🎤 microfone, 🌐 pesquisa na internet (chave do Gemini) com as FONTES no fim da resposta, anexos e terminal. Aba "⬅ Jurídico" para voltar. Também em 🧰 Ferramentas.

> **28/12-T — 💬 Estúdio no lugar do Modular + 🧹 peneira na importação:** o botão azul "💬 Estúdio" abre o AI Studio (chat simples com voz) em tela cheia, com a aba "Jurídico ↩" (beirada direita) sempre visível para voltar (e o voltar do Android volta a página). 🧹 "Limpar on/off": ao importar, tira assinatura eletrônica, avisos da Lei 11.419, código verificador, rodapé do PJe, links, números de página e cabeçalho repetido no mesmo lugar em metade das páginas (regras copiadas do Limpador; testado: nenhuma frase de conteúdo perdida). Botão "🛟 Importar (Termux)" ao lado de Arquivo. Mini Jurídico (modular) saiu das Ferramentas. 🎤 Trava final do microfone: mais de 4 "ligar" em 15 s = recusa.

> **28/12-S — 🧯 o erro vermelho da importação (de novo):** o leitor velho (sk-porteiro.js) pegava o leitor novo do app e trocava o motor dele pelo 3.11 — agora carrega o dele à parte e não mexe no do app; e a importação é sempre lida dentro do app primeiro, mesmo com endereço de servidor salvo. 🛟 Botão **2º jeito** ao lado de Arquivo: lê pelo motor (Termux/PC) ou por outro leitor e põe o texto na caixa. O botão ⚖️ Modular saiu da tela principal (o voltar fechava tudo) — ele continua em 🧰 Ferramentas.

> **28/12-R — 🛟 2º caminho na importação:** se ler dentro do app falhar (foto, PDF escaneado, Word .doc antigo, erro), o app pergunta SOZINHO ao motor do jurídico ligado no Termux ou no PC (npm start, porta 8080) e traz o texto. Vale na tela principal, no filtrador, no chat Livre e no ⚖️ Modular. Sem motor ligado, aparece o aviso de como ligar.

> **28/12-Q — ⚖️ botão "Modular" na tela principal:** abre o jurídico modular em TELA CHEIA (sem janelinha) — importa qualquer formato (PDF, Word, ODT, EPUB, TXT, MD, RTF, HTML, XML, JSON, TSX…), Word no SEU modelo (papel timbrado, {{TEXTO}}), conversa, voz, regras, Ollama e terminal. Voltar = botão voltar do Android.

> **28/12-P — 🧯 "API version 5.x does not match the Worker version 3.11.174" (erro ao importar PDF):** o leitor de PDF antigo do sk-porteiro.js se metia no novo; agora o leitor novo usa um motor só dele (importação e filtrador). Reproduzido e testado. 🎤 O microfone ignora um 2º "ligar" enquanto a janela do Google está aberta.

> **28/12-O — 🐞 microfone em laço:** quando o ditado dava erro, o app mandava religar DUAS vezes (pelo "erro" e pelo "terminou"), e cada uma de novo duas: 2, 4, 8… Agora religa uma vez só, para depois de 3 falhas e, se o erro for de rede/serviço (o que o APK dá), troca sozinho para gravar e transcrever (Groq grátis ou Gemini). Simulado: no máximo 3 tentativas.

> **28/12-N — 📄 Word no chat Livre:** cada resposta tem o botão 📄 Word (padrão do jurídico). Use com ⚖️ Regras on para gerar a peça. Versão em verde no alto: "v1.7.6 · 28/12-N".

> **28/12-M — 🏷 a versão aparece no alto da tela (verde: "v1.7.6 · 28/12-M").** Antes a etiqueta era fixa em "29/10-E" e não dava para saber qual montagem estava aberta. ⚠️ As mudanças só aparecem depois de MONTAR de novo (GitHub: APK ou "Juridico-abre-pelo-index"); um index montado antes continua igual.

> **28/12-L — 💬 chat Livre sem servidor de verdade:** lembra a conversa (antes esquecia a cada mensagem), usa a chave que você põe na tela dele, e tem o botão **⚖️ Regras on/off** (ligado = as regras do jurídico; desligado = conversa livre). Fala pela voz do Android. 🔬 Filtrador e chat Livre importam qualquer formato. 🧰 Novas ferramentas: Conversor de Backups e Teste da IA no APK.

> **28/12-K — 📥 importar qualquer formato:** PDF, Word (.docx), ODT, EPUB, TXT, MD, HTML, XML, JSON, CSV, RTF e código (TSX/TS/JS). ⚠️ **Antes de instalar um APK novo, faça 💾 backup** — cada APK montado no GitHub tem assinatura diferente; o Android pede para desinstalar o antigo, e isso apaga o que está salvo só no celular (quem usa o Neon não perde).

> **28/12-J — 🔗 importar por link e 📄 subir seu modelo Word (cabeçalho) sem servidor.** Conferido: todas as chamadas do chat e da importação têm resposta dentro do APK (as do servidor que sobram: Google Drive, uso/crédito da IA de demonstração).

> **28/12-I — 🎙 mandar áudio no chat sem servidor:** o arquivo de áudio é transcrito com a sua chave (Groq grátis ou Gemini), pelo mesmo transcritor do microfone.

> **28/12-H — 📱 APK funcionando sem servidor:**
> - 📥 **Importar arquivo** (PDF, Word .docx, TXT, HTML…) agora é feito dentro do app (`client/src/lib/extrair-local.ts`): antes chamava o servidor, que não existe no APK, e dava erro.
> - 📄 **Word** montado dentro do app (`client/src/lib/word-local.ts`), com o MESMO código do servidor (margens, fonte, recuo de 4 cm).
> - ⚖️ **Regras da IA no APK = regras do servidor** (nada inventado, no máximo 15 páginas, jurisprudência só das ementas, as 2 mais fortes). O plano-b.js tinha a cópia antiga; `ferramentas/regras-plano-b.cjs` copia sozinho na montagem.
> - (e o que já vinha:) **baixar, falar e ouvir.** O navegador interno do APK não baixa arquivo, não fala e não ouve. Agora, só dentro do APK (`client/src/lib/apk-nativo.ts`): ⬇ todo "baixar" (Word, CSV, JSON…) salva em Documentos/SK-Juridico e abre o compartilhar do Android; 🔊 a voz sai pelo Android (a que você escolhe em Configurações → Texto para fala, ex.: pt-br-x-pte); 🎤 o ditado usa o Google pelo Android. Plugins novos: @capacitor/filesystem, @capacitor/share, @capacitor-community/text-to-speech, @capgo/capacitor-speech-recognition (todos da versão 8, igual ao Capacitor). No navegador e no PC nada muda.

> **28/12-F:** 🧑‍💻 Mini SK JS 28/12-C — chat livre que olha o código, com a IA que você escolher; 🪶 Econômico liga/desliga.

> **28/12-E:** 🧑‍💻 Mini SK JS 28/12-B — a IA enxerga a árvore e sabe criar, ler pasta/projeto, rodar no terminal e montar banco, gastando pouco; o botão Aplicar voltou.

> **28/12-D:** 🗺 SK Mapa 28/12-J (o desenho voltou, aberto em cima) e 🐞 Caça-Bug 2.53.

> **28/12-C:** 🗺 SK Mapa 28/12-I (mapa em lista que cabe no celular, restaurar abre a conversa) e 🐞 Caça-Bug 2.52.

> **28/12-B:** 🗺 SK Mapa 28/12-H (📖 explicar o ambiente, 💾 salvar códigos do chat) e 🐞 Caça-Bug 2.51.

> **28/12-A:** 🧑‍💻 Mini SK JS 28/12-A dentro — 🪶 leve de verdade (uma pergunta com projeto aberto caiu de ~71 mil letras para ~260); sem o 🧭 guia. Continua com o conserto do APK (24/12-Z).

> **24/12-Z — APK:** as ferramentas HTML (SK Mapa, Caça-Bug, AI Studio…) agora falam com a IA dentro do APK. O CapacitorHttp ligado deixava a janelinha esperando para sempre (parecia CORS); cada ferramenta volta a usar o fetch do navegador (`ferramentas/fetch-original.cjs`, que o GitHub roda sozinho). O campo livre continua igual.

- **Botões novos na tela principal:** 💬 **Meu Chat** (o chat livre completo), 🔗 **Links** (Colador com 📌 links fixos) e 🧰 **Ferramentas**.
  Cada um abre na sua janelinha (iframe), dentro do jurídico: Meu Chat, Mini Jurídico, Caça-Bug, Montador Universal, Colador, 🦙 Ollama, Verificador de Citações, Calculadora da Sentença (+ Auditoria e Comparador, que já eram telas dele).
- **🔑 Chave própria** reconhece qualquer chave pelo começo: Gemini (AIza… e a nova **AQ.…**), Claude (sk-ant-, antes era confundida com a do ChatGPT), Groq, OpenRouter, Perplexity, xAI, ChatGPT e `ollama`.
  - **🔄 Ver modelos**: pergunta ao provedor quais modelos existem hoje; toque no que quiser.
  - **✏️ Prefixos**: se mudarem o começo das chaves, cadastre o novo (uma linha: `começo | nome | endereço | modelo`). Fica no aparelho.
  - **🦙 Procurar o Ollama**: abre a página do Ollama (liga, baixa e escolhe o modelo).
- **Modelos novos num lugar só** (`shared/modelos-ia.ts`): Gemini 3.8 Flash, Gemini 3.1 Pro, Claude Sonnet 5.5. Sem mexer no código: `dados/.env` → `GEMINI_RAPIDO=` / `GEMINI_FORTE=` / `CLAUDE_MODELO=`.
- **🛟 Reserva do Gemini:** se o Google tirar um modelo do ar (erro 404), tenta o próximo da lista sozinho e guarda o que funcionou.
- Os nomes velhos guardados no aparelho (Gemini 2.0, Claude 3.5) são trocados sozinhos pelos novos.
- A chave nova do Gemini (**AQ.**) funciona em tudo (antes só a AIza).

---

# ⚖️ SK Jurídico 1.7.5 — 15/11: celular sem "falta servidor" e processo grande inteiro

- **No celular (Termux, pelo 💻 Terminal do Laboratório):** o `npm run dev` agora **espera o servidor ficar pronto** e só depois liga a tela. Antes a tela abria primeiro e tudo dava "falta servidor". Quando aparecer **✅ Servidor pronto**, abra a porta **5173** (👁 Visualizar → 5173).
- Se o servidor parar antes de ficar pronto, ele avisa com **❌** — mande um print das linhas amarelas `[servidor]`.
- **Importar PDF:** lia no máximo 500 páginas e cortava o resto. Agora lê o processo inteiro.

# ⚖️ SK Jurídico 1.7.4 — 14/11: botões de voltar/avançar e tela maior no PC

- No programa do PC aparece uma barrinha no canto de baixo: **⬅ voltar · ➡ avançar · 🔍− · 🔍+** (diminuir/aumentar a tela).
- A tela já abre **maior** (115%) e **maximizada**. O tamanho que você escolher fica guardado (SK-Juridico\tamanho-da-tela.txt).
- Atalhos: Ctrl + / Ctrl − / Ctrl 0 (tamanho) · Alt ← / Alt → (voltar/avançar).

# ⚖️ SK Jurídico 1.7.3 — 13/11: as regras do Dr. Maikon de volta na IA

A IA da versão final estava mandando fazer o contrário do que você quer: "no MÍNIMO 15 páginas",
"no mínimo 5 julgados com ementa" e "cite doutrina" — é isso que faz a IA INVENTAR jurisprudência.
Agora (arquivo `server/routes/ai.ts`):
- **No MÁXIMO 15 páginas**, objetiva e incisiva (sem enchimento).
- **Jurisprudência SÓ das ementas que você fornece**; se vierem várias, ela escolhe as **2 mais fortes**,
  cita tribunal, processo e data exatamente como vieram, resume e destaca o trecho principal.
  Sem ementa fornecida → ela escreve [INSERIR JURISPRUDÊNCIA: tema a pesquisar] e não cita nada.
- **Nada de doutrina, súmula ou tema inventado**: só lei e artigo que ela tem certeza que existem.
- A **minuta** primeiro identifica a área e a **peça adequada** ao momento do processo.

# (1.7.2) O PROGRAMA .exe liga o motor sozinho

**Por que antes dava "não existe servidor" em tudo:** o jurídico 1.7 tem duas partes — a **tela** (`client/`)
e o **motor** (`server/`, que salva, chama a IA e consulta os tribunais). Aberto só pela prévia, a tela aparece,
mas o motor fica desligado — aí todo botão fica vermelho. Agora o programa .exe **liga o motor por dentro**.

## 🪟 Como gerar o programa (igual aos outros)
1. No Mini SK: abra este zip como projeto → 🐙 GitHub → crie um repositório **privado** → enviar.
2. No GitHub: **Actions** → **Montar o SK Jurídico** → **Run workflow**.
3. O GitHub monta, **liga o programa de verdade e confere se o motor responde**. Verde ✔ →
   **Releases** → **SK-Juridico-Instalar.exe** (ou o `SK-Juridico-sem-instalar.exe`).
4. Abriu o programa → ele liga o motor → a tela aparece já funcionando. Sem terminal.

- **Seus dados:** `C:\Users\<você>\SK-Juridico\dados` (fácil de achar e de copiar para o HD).
  Sem banco, salva no arquivo `sk-juridico-local-data.json` dessa pasta. Com banco: **Configurações** → cole o endereço do Neon ou do Supabase.
- **Importar processo:** agora até **1 GB** por arquivo (antes 50 MB).
- **Voz Francisco grátis** já vem dentro.
- **Deu erro?** O programa avisa e guarda tudo em `SK-Juridico\registro.txt` — mande esse arquivo para a IA.

---

# ⚖️ SK Jurídico 1.7.1 — versão SIMPLIFICADA (28/10)

O mesmo jurídico 1.7 (com todos os consertos de 28/10 — veja `LEIA-ME-1.7.1.md`),
só que **arrumado do jeito simples**, igual às versões que funcionavam:

```
client/    a TELA (o que você vê)
server/    o MOTOR (salva, chama a IA, consulta tribunais)
shared/    as tabelas do banco
package.json   UM só, com npm (sem pnpm)
```
As pastas de modelos do Replit que não eram usadas foram para `_sobras-do-replit/` (nada foi apagado).
O `electron/` (programa .exe antigo) ficou guardado, ainda sem ajustar para esta arrumação.

## 📱 Jeito mais fácil (sem rodar nada pesado no celular): o GitHub monta
1. No Mini SK: abra este projeto → 🐙 GitHub → mande para um repositório seu.
2. No GitHub: **Actions** → **Montar o SK Jurídico** → **Run workflow**.
3. Verde ✔ → **Artifacts**:
   - **Juridico-abre-pelo-index** → um `index.html` que abre sozinho (celular, PWA, Netlify, pen drive).
   - **Juridico-APK** → o app Android.
   - **Juridico-computador** → a versão com servidor.
   Sem servidor, o 🧩 plano B salva no aparelho e a IA fala direto com o Gemini (pede a sua chave uma vez).

## 💻 No computador (Mini SK para PC → 💻 Terminal, dentro da pasta)
```
npm install
npm run dev
```
Abra **http://localhost:5173** (o servidor fica na 8080).
Sem banco: salva no arquivo `sk-juridico-local-data.json`, aqui na pasta.
Com banco: no app, **Configurações** → cole o endereço do **Neon** ou do **Supabase**; para criar as tabelas: `npm run banco`.

Outros comandos: `npm run index` (gera a versão "abre pelo index" em `dist/index`),
`npm run build` + `npm start` (um programa só, abre em http://localhost:8080).

Deu erro? Botão 🐞 → 📋 Copiar → mande para a IA.
