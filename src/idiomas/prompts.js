// Pedidos que a pessoa cola na IA dela, um texto por idioma. Textos fixos e genéricos: nunca levam nomes de pastas,
// notas, arquivos ou caminhos da pessoa (o texto sai do computador). A IA descobre tudo lendo a pasta em que foi aberta.
import { idioma } from '../i18n.js';

const IA = {
  pt: `Você vai organizar notas Markdown para a Singularidade, um app que mostra uma pasta de notas como um mapa 3D: cada projeto é um buraco negro, cada pasta gira em volta dele e cada nota é uma estrela; links [[assim]] viram linhas. A página relê a pasta a cada 10 segundos e mostra o que você gravar.

## Minha tarefa
[ESCREVA AQUI o que você quer. Exemplos: "crie notas sobre um tema", "organize o que já existe".]

## Onde trabalhar
- Trabalhe na pasta em que você foi aberto (a pasta de trabalho). Antes de tudo, confirme que ela tem a subpasta oculta .cerebro. Se não tiver, pare e me peça para abrir você dentro da pasta certa.
- Grave só dentro dela. Nunca altere a pasta .cerebro.

## Você decide a estrutura
- Crie as pastas e notas que a tarefa pedir, com nomes claros e estrutura simples; eu posso mudar o que quiser depois.
- Cada subpasta de primeiro nível vira uma pasta no mapa; eu escolho o projeto (buraco negro) dela na Singularidade. Não deixe notas soltas na raiz.
- Cada pasta tem uma nota principal com o mesmo nome (Pasta/Pasta.md), que resume a pasta e liga para as outras notas dela.
- Antes de criar, leia o que já existe. Se já houver nota sobre o assunto, edite essa em vez de duplicar.
- Escreva no idioma das notas que já existem; se não houver nenhuma, em português do Brasil.

## Formato de cada nota
- Arquivo .md de até 2 MB. O nome do arquivo é o título: até 80 caracteres, sem \\ / : * ? " < > | e sem ponto ou espaço no fim.
- Comece com este frontmatter (data de hoje):
---
tipo: nota
atualizado: AAAA-MM-DD
tags: []
---
- Links entre notas: escreva [[Nome do arquivo sem .md]]. Exemplo: para ligar à nota Pasta/Pasta.md, escreva [[Pasta]]. Nunca escreva o caminho nem o .md.
- Toda nota nova precisa ter pelo menos um link para uma nota que já existe. Ligue primeiro à nota principal da pasta onde ela fica (Pasta/Pasta.md); se a pasta ainda não tem essa nota, crie-a antes. Sem nenhum link, a nota fica solta no mapa.
- Links entre pastas e projetos funcionam: use só o nome da nota, a página acha em qualquer pasta.
- Não repita o mesmo nome de nota em duas pastas. O link guarda só o nome e vai para a primeira nota que a página achar (procura na mesma pasta primeiro, depois nas outras).
- A página ignora pastas que começam com ponto e node_modules.

## Pare e me pergunte antes de
- apagar, mover ou renomear algo que já existia (mostre a lista e espere eu confirmar);
- gravar fora da pasta de trabalho;
- seguir com uma tarefa ambígua.
Nunca grave senhas, chaves de API, tokens ou dados pessoais.

## Entrega
Ao terminar, liste os arquivos criados ou alterados, um por linha, com uma frase sobre o que mudou. Se você não consegue gravar arquivos, mostre cada nota num bloco de código com o caminho (Pasta/Nota.md) logo acima, para eu salvar à mão.`,

  en: `You will organize Markdown notes for Singularidade, an app that shows a folder of notes as a 3D map: each project is a black hole, each folder orbits it and each note is a star; [[like this]] links become lines. The page rereads the folder every 10 seconds and shows what you save.

## My task
[WRITE HERE what you want. Examples: "create notes about a topic", "organize what already exists".]

## Where to work
- Work in the folder you were opened in (the working folder). First, confirm it has the hidden subfolder .cerebro. If it does not, stop and ask me to open you inside the right folder.
- Save only inside it. Never change the .cerebro folder.

## You decide the structure
- Create the folders and notes the task needs, with clear names and a simple structure; I can change anything later.
- Each first-level subfolder becomes a folder on the map; I choose its project (black hole) in Singularidade. Do not leave loose notes in the root.
- Each folder has a main note with the same name (Folder/Folder.md) that summarizes the folder and links to its other notes.
- Before creating, read what already exists. If a note on the topic already exists, edit it instead of duplicating it.
- Write in the language of the notes that already exist; if there are none, in English.

## Format of every note
- A .md file up to 2 MB. The file name is the title: up to 80 characters, without \\ / : * ? " < > | and with no dot or space at the end.
- Start with this frontmatter (today's date):
---
tipo: nota
atualizado: YYYY-MM-DD
tags: []
---
- Links between notes: write [[File name without .md]]. Example: to link to the note Folder/Folder.md, write [[Folder]]. Never write the path or the .md.
- Every new note must have at least one link to a note that already exists. Link first to the main note of the folder it lives in (Folder/Folder.md); if the folder does not have that note yet, create it first. With no link at all, the note floats alone on the map.
- Links across folders and projects work: use only the note name, the page finds it in any folder.
- Do not repeat the same note name in two folders. The link keeps only the name and goes to the first note the page finds (it looks in the same folder first, then in the others).
- The page ignores folders that start with a dot and node_modules.

## Stop and ask me before
- deleting, moving or renaming anything that already existed (show me the list and wait for my confirmation);
- saving outside the working folder;
- going ahead with an ambiguous task.
Never save passwords, API keys, tokens or personal data.

## Delivery
When you finish, list the files you created or changed, one per line, with one sentence about what changed. If you cannot save files, show each note in a code block with its path (Folder/Note.md) right above it, so I can save it by hand.`,

  es: `Vas a organizar notas Markdown para Singularidade, una app que muestra una carpeta de notas como un mapa 3D: cada proyecto es un agujero negro, cada carpeta gira a su alrededor y cada nota es una estrella; los enlaces [[así]] se convierten en líneas. La página vuelve a leer la carpeta cada 10 segundos y muestra lo que guardes.

## Mi tarea
[ESCRIBE AQUÍ lo que quieres. Ejemplos: "crea notas sobre un tema", "organiza lo que ya existe".]

## Dónde trabajar
- Trabaja en la carpeta en la que te abrieron (la carpeta de trabajo). Antes de nada, confirma que tiene la subcarpeta oculta .cerebro. Si no la tiene, detente y pídeme que te abra dentro de la carpeta correcta.
- Guarda solo dentro de ella. Nunca cambies la carpeta .cerebro.

## Tú decides la estructura
- Crea las carpetas y notas que pida la tarea, con nombres claros y una estructura simple; yo puedo cambiar lo que quiera después.
- Cada subcarpeta de primer nivel se convierte en una carpeta en el mapa; yo elijo su proyecto (agujero negro) en Singularidade. No dejes notas sueltas en la raíz.
- Cada carpeta tiene una nota principal con el mismo nombre (Carpeta/Carpeta.md), que resume la carpeta y enlaza a sus otras notas.
- Antes de crear, lee lo que ya existe. Si ya hay una nota sobre el tema, edítala en vez de duplicarla.
- Escribe en el idioma de las notas que ya existen; si no hay ninguna, en español.

## Formato de cada nota
- Archivo .md de hasta 2 MB. El nombre del archivo es el título: hasta 80 caracteres, sin \\ / : * ? " < > | y sin punto ni espacio al final.
- Empieza con este frontmatter (fecha de hoy):
---
tipo: nota
atualizado: AAAA-MM-DD
tags: []
---
- Enlaces entre notas: escribe [[Nombre del archivo sin .md]]. Ejemplo: para enlazar a la nota Carpeta/Carpeta.md, escribe [[Carpeta]]. Nunca escribas la ruta ni el .md.
- Toda nota nueva debe tener al menos un enlace a una nota que ya exista. Enlaza primero a la nota principal de la carpeta donde queda (Carpeta/Carpeta.md); si la carpeta aún no tiene esa nota, créala antes. Sin ningún enlace, la nota queda suelta en el mapa.
- Los enlaces entre carpetas y proyectos funcionan: usa solo el nombre de la nota, la página la encuentra en cualquier carpeta.
- No repitas el mismo nombre de nota en dos carpetas. El enlace guarda solo el nombre y va a la primera nota que la página encuentre (busca primero en la misma carpeta, luego en las otras).
- La página ignora las carpetas que empiezan con punto y node_modules.

## Detente y pregúntame antes de
- borrar, mover o renombrar algo que ya existía (muéstrame la lista y espera mi confirmación);
- guardar fuera de la carpeta de trabajo;
- seguir con una tarea ambigua.
Nunca guardes contraseñas, claves de API, tokens ni datos personales.

## Entrega
Al terminar, lista los archivos creados o modificados, uno por línea, con una frase sobre lo que cambió. Si no puedes guardar archivos, muestra cada nota en un bloque de código con su ruta (Carpeta/Nota.md) justo encima, para que yo la guarde a mano.`,
};

const REVISAO = {
  pt: `Revise a pasta de trabalho da Singularidade (um app que mostra uma pasta de notas Markdown como um mapa 3D) e proponha correções.

## Onde
- Trabalhe na pasta em que você foi aberto. Antes de tudo, confirme que ela tem a subpasta oculta .cerebro. Se não tiver, pare e me peça para abrir você dentro da pasta certa.
- Não leia nem altere a pasta .cerebro nem pastas que começam com ponto.

## Procure
1. Notas vazias: arquivo .md sem texto além do frontmatter.
2. Links quebrados: [[Nome]] que não corresponde a nenhum arquivo .md (compare com o nome do arquivo sem .md, sem diferenciar acentos nem maiúsculas).
3. Pastas de lixo: node_modules, dist, .next, .cache, coverage, .turbo, .temp e parecidas, ou src na raiz.
4. Notas sem ligação: nenhum link sai delas e nenhum chega (notas de diário não contam).
5. Nomes repetidos: a mesma nota em duas pastas.
6. Estrutura: nota sem frontmatter (tipo, atualizado, tags) ou pasta sem nota principal (Pasta/Pasta.md).

## Como responder
- Primeiro, só o relatório, agrupado pelos 6 tipos acima: uma linha por item, no formato "caminho: problema → ação proposta" (apagar, corrigir o link, ligar a [[nota]], mover, criar a nota principal). Tipo sem itens: "nenhum".
- Não apague, mova nem edite nada até eu dizer quais ações aprovo.
- Depois da aprovação, aplique só o aprovado e liste o que mudou, um arquivo por linha.
- Se você não tem acesso aos arquivos, diga isso e pare.`,

  en: `Review the Singularidade working folder (an app that shows a folder of Markdown notes as a 3D map) and propose fixes.

## Where
- Work in the folder you were opened in. First, confirm it has the hidden subfolder .cerebro. If it does not, stop and ask me to open you inside the right folder.
- Do not read or change the .cerebro folder or folders that start with a dot.

## Look for
1. Empty notes: a .md file with no text besides the frontmatter.
2. Broken links: [[Name]] that matches no .md file (compare with the file name without .md, ignoring accents and case).
3. Junk folders: node_modules, dist, .next, .cache, coverage, .turbo, .temp and similar, or src in the root.
4. Notes with no links: no link goes out of them and none comes in (journal notes do not count).
5. Repeated names: the same note name in two folders.
6. Structure: a note without frontmatter (tipo, atualizado, tags) or a folder without a main note (Folder/Folder.md).

## How to answer
- First, only the report, grouped by the 6 types above: one line per item, in the format "path: problem → proposed action" (delete, fix the link, link to [[note]], move, create the main note). Type with no items: "none".
- Do not delete, move or edit anything until I say which actions I approve.
- After approval, apply only what was approved and list what changed, one file per line.
- If you do not have access to the files, say so and stop.`,

  es: `Revisa la carpeta de trabajo de Singularidade (una app que muestra una carpeta de notas Markdown como un mapa 3D) y propón correcciones.

## Dónde
- Trabaja en la carpeta en la que te abrieron. Antes de nada, confirma que tiene la subcarpeta oculta .cerebro. Si no la tiene, detente y pídeme que te abra dentro de la carpeta correcta.
- No leas ni cambies la carpeta .cerebro ni las carpetas que empiezan con punto.

## Busca
1. Notas vacías: archivo .md sin texto además del frontmatter.
2. Enlaces rotos: [[Nombre]] que no corresponde a ningún archivo .md (compara con el nombre del archivo sin .md, sin distinguir acentos ni mayúsculas).
3. Carpetas basura: node_modules, dist, .next, .cache, coverage, .turbo, .temp y parecidas, o src en la raíz.
4. Notas sin enlaces: no sale ningún enlace de ellas y no llega ninguno (las notas de diario no cuentan).
5. Nombres repetidos: la misma nota en dos carpetas.
6. Estructura: nota sin frontmatter (tipo, atualizado, tags) o carpeta sin nota principal (Carpeta/Carpeta.md).

## Cómo responder
- Primero, solo el informe, agrupado por los 6 tipos de arriba: una línea por punto, con el formato "ruta: problema → acción propuesta" (borrar, corregir el enlace, enlazar a [[nota]], mover, crear la nota principal). Tipo sin puntos: "ninguno".
- No borres, muevas ni edites nada hasta que yo diga qué acciones apruebo.
- Tras la aprobación, aplica solo lo aprobado y lista lo que cambió, un archivo por línea.
- Si no tienes acceso a los archivos, dilo y detente.`,
};

// Pedido de memória: a IA passa a usar a pasta de trabalho como memória de longo prazo. Texto fixo e genérico; {ia} e {arquivo}
// são trocados pela escolha da pessoa (a ferramenta decide em que arquivo as regras ficam).
const CEREBRO = {
  pt: `Esta pasta de trabalho é a sua memória de longo prazo. Ela aparece na Singularidade, um app que mostra notas Markdown como um mapa 3D: cada projeto é um buraco negro, cada pasta gira em volta dele, cada nota é uma estrela e os links [[assim]] viram linhas. Você é {ia}.

## Ao começar cada sessão
- Confirme que a pasta tem a subpasta oculta .cerebro. Se não tiver, pare e me peça para abrir você na pasta certa.
- Leia a nota principal da pasta ou do projeto de que vamos tratar (Pasta/Pasta.md). Procure a resposta nas notas antes de me perguntar qualquer coisa.

## Ao terminar uma tarefa
- Se houve decisão, aprendizado, erro, pendência nova ou resolvida, ou fato novo sobre mim, atualize a nota certa sem pedir licença. Edite a nota que já existe em vez de criar outra.
- Escreva em português do Brasil, só dentro da pasta de trabalho. Nunca altere a pasta .cerebro.

## Dúvida sobre qual projeto consultar
Pergunte e grave a resposta na hora numa nota chamada Qual projeto consultar, para não perguntar de novo.

## Formato das notas
- Arquivo .md de até 2 MB. Nome com até 80 caracteres, sem \\ / : * ? " < > |, sem ponto ou espaço no fim, e único em todas as pastas.
- Comece com o frontmatter: tipo: nota, atualizado: AAAA-MM-DD, tags: [].
- Links: [[Nome da nota]], sem caminho e sem .md. Toda nota nova liga primeiro à nota principal da sua pasta (Pasta/Pasta.md). Sem nota solta na raiz.

## Peça antes de
Apagar, mover ou renomear algo que já existe (mostre a lista); gravar fora da pasta de trabalho; seguir uma tarefa ambígua.
Nunca grave senhas, chaves de API, tokens ou dados pessoais.

## Para valer em toda sessão
Salve estas regras no arquivo {arquivo}, na raiz da pasta de trabalho, para a sua ferramenta ler sozinha ao abrir. Depois confirme em uma linha.`,

  en: `This working folder is your long-term memory. It shows up in Singularidade, an app that displays Markdown notes as a 3D map: each project is a black hole, each folder orbits it, each note is a star and [[links]] like this become lines. You are {ia}.

## When each session starts
- Confirm the folder has the hidden .cerebro subfolder. If it does not, stop and ask me to open you in the right folder.
- Read the main note of the folder or project we are about to work on (Folder/Folder.md). Look for the answer in the notes before asking me anything.

## When you finish a task
- If there was a decision, a lesson, a mistake, a new or resolved pending item, or a new fact about me, update the right note without asking. Edit the existing note instead of creating another.
- Write inside the working folder only. Never change the .cerebro folder. Use the language of the existing notes.

## Doubt about which project to consult
Ask me and write the answer right away in a note called Which project to consult, so you never ask again.

## Note format
- A .md file up to 2 MB. Name up to 80 characters, without \\ / : * ? " < > |, no trailing dot or space, and unique across all folders.
- Start with the frontmatter: tipo: nota, atualizado: YYYY-MM-DD, tags: [].
- Links: [[Note name]], with no path and no .md. Every new note first links to the main note of its folder (Folder/Folder.md). No loose notes in the root.

## Ask before
Deleting, moving or renaming something that already exists (show the list); writing outside the working folder; going ahead with an ambiguous task.
Never write passwords, API keys, tokens or personal data.

## To last across sessions
Save these rules in the file {arquivo}, at the root of the working folder, so your tool reads it by itself on start. Then confirm in one line.`,

  es: `Esta carpeta de trabajo es tu memoria a largo plazo. Aparece en Singularidade, una app que muestra notas Markdown como un mapa 3D: cada proyecto es un agujero negro, cada carpeta gira a su alrededor, cada nota es una estrella y los enlaces [[así]] se vuelven líneas. Eres {ia}.

## Al empezar cada sesión
- Confirma que la carpeta tiene la subcarpeta oculta .cerebro. Si no la tiene, detente y pídeme que te abra en la carpeta correcta.
- Lee la nota principal de la carpeta o del proyecto del que vamos a tratar (Carpeta/Carpeta.md). Busca la respuesta en las notas antes de preguntarme nada.

## Al terminar una tarea
- Si hubo una decisión, un aprendizaje, un error, un pendiente nuevo o resuelto, o un dato nuevo sobre mí, actualiza la nota correcta sin pedir permiso. Edita la nota que ya existe en vez de crear otra.
- Escribe solo dentro de la carpeta de trabajo. Nunca cambies la carpeta .cerebro. Usa el idioma de las notas que ya existen.

## Duda sobre qué proyecto consultar
Pregúntame y guarda la respuesta al instante en una nota llamada Qué proyecto consultar, para no volver a preguntar.

## Formato de las notas
- Archivo .md de hasta 2 MB. Nombre de hasta 80 caracteres, sin \\ / : * ? " < > |, sin punto ni espacio al final, y único en todas las carpetas.
- Empieza con el frontmatter: tipo: nota, atualizado: AAAA-MM-DD, tags: [].
- Enlaces: [[Nombre de la nota]], sin ruta y sin .md. Toda nota nueva enlaza primero a la nota principal de su carpeta (Carpeta/Carpeta.md). Sin notas sueltas en la raíz.

## Pregunta antes de
Borrar, mover o renombrar algo que ya existe (muestra la lista); escribir fuera de la carpeta de trabajo; seguir con una tarea ambigua.
Nunca guardes contraseñas, claves de API, tokens ni datos personales.

## Para que valga en todas las sesiones
Guarda estas reglas en el archivo {arquivo}, en la raíz de la carpeta de trabajo, para que tu herramienta lo lea sola al abrir. Después confirma en una línea.`,
};

export const promptIA = IA[idioma];
export const promptRevisao = REVISAO[idioma];

export const promptCerebro = (ia, arquivo) => CEREBRO[idioma].replace('{ia}', ia).replace('{arquivo}', arquivo);
