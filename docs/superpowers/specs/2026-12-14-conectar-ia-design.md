# Conectar minha IA (design curto)

**Intenção:** quem usa a Singularidade cola num agente de IA um texto curto e genérico, e o agente passa a usar a pasta de trabalho como memória de longo prazo (ler ao abrir, gravar decisões e aprendizados, perguntar e gravar a dúvida de projeto).

**Metas:** botão novo na tela inicial (e item no Menu) com o mesmo visual dos outros; funciona no celular; três idiomas; nada pessoal no texto; nada é enviado (só área de transferência).
**Fora do escopo:** hooks e scripts do Claude Code (longos e só dele); gravar o arquivo de regras pelo app.
**Anti-meta:** permitir combinação sem sentido (IA de um lado, ferramenta de outro).

**Abordagens consideradas:** (1) duas escolhas, IA e ferramenta; (2) uma escolha, pelo par ferramenta e IA; (3) um texto por ferramenta, com hooks no Claude Code. **Escolhida: 2.** Quatro cartões: Antigravity (Gemini), Claude Code (Claude), Codex (GPT), Cursor (Grok e outros), com "na CLI ou no VS Code" onde vale. Texto único; a escolha troca só o nome da IA e o arquivo de regras.

**Arquivos de regras (a confirmar nas ferramentas):** Antigravity `GEMINI.md`, Claude Code `CLAUDE.md`, Codex `AGENTS.md`, Cursor `AGENTS.md`.

**Feito:** `src/idiomas/prompts.js` (`promptCerebro`), `src/main.js` (`preencherConectarIA`, `abrirAjuda(true)`), `src/index.html` (botão e item de menu), `src/estilo.css` (`.cartao-ia`), traduções em `src/idiomas/main.js`. Usa o painel lateral e a caixa de cópia que já existiam.
