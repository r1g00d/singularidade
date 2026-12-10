// Pedido que a pessoa cola na IA dela: um texto por idioma (nomes de arquivo, tag e chaves do frontmatter ficam como estão).
import { idioma } from '../i18n.js';

const PT = ({ nome, pastas, soltas }) => `Você vai criar e editar notas Markdown na pasta de trabalho da Singularidade, um mapa 3D de notas. A página relê a pasta a cada 10 segundos e mostra o que você gravar.

Onde trabalhar:
- A pasta de trabalho se chama ${nome}: é a pasta que contém a subpasta oculta .cerebro. Trabalhe só nela (se não estiver dentro dela, peça o caminho a mim) e não procure o singularidade.html.
- Pastas de notas que existem hoje: ${pastas}. Antes de escrever, liste a pasta e leia a nota principal de cada pasta que for tocar.
- Escreva em português do Brasil.

Como a pasta funciona:
- Cada subpasta de primeiro nível é uma pasta de notas no mapa. Eu agrupo as pastas em projetos; cada projeto é um buraco negro. Notas soltas na raiz formam o grupo ${soltas}.
- A nota principal de uma pasta tem o nome da pasta (Pasta/Pasta.md) e vira a estrela. A primeira nota com a tag indice de um projeto vira o buraco negro dele.

Em toda nota que você criar ou editar:
- Grave só arquivos .md, dentro da subpasta certa. Pode criar pasta nova: eu escolho o projeto dela na Singularidade.
- Comece com frontmatter: tipo, atualizado (AAAA-MM-DD) e tags.
- Ligue notas com [[Nome da nota]]; links entre projetos funcionam. Toda nota nova precisa ligar a pelo menos uma nota que já existe, de preferência a nota principal da pasta.

Nunca:
- apague ou mova notas sem me mostrar a lista e eu confirmar;
- altere as pastas originais que adicionei (elas só são copiadas para cá) nem a pasta .cerebro;
- grave senhas, chaves de API, tokens ou dados pessoais.

Minha tarefa: [ESCREVA AQUI o que você quer, por exemplo: criar notas sobre um tema, ou organizar o que já existe]. Se a tarefa não estiver clara, pergunte antes de gravar.

Ao terminar, liste os arquivos criados ou alterados, um por linha.`;

const EN = ({ nome, pastas, soltas }) => `You will create and edit Markdown notes in the Singularidade working folder, a 3D map of notes. The page rereads the folder every 10 seconds and shows what you save.

Where to work:
- The working folder is called ${nome}: it is the folder that contains the hidden subfolder .cerebro. Work only in it (if you are not inside it, ask me for the path) and do not look for singularidade.html.
- Note folders that exist today: ${pastas}. Before writing, list the folder and read the main note of every folder you will touch.
- Write in English.

How the folder works:
- Each first-level subfolder is a note folder on the map. I group the folders into projects; each project is a black hole. Loose notes in the root form the group ${soltas}.
- The main note of a folder has the folder's name (Folder/Folder.md) and becomes the star. The first note with the tag indice in a project becomes its black hole.

In every note you create or edit:
- Save only .md files, inside the right subfolder. You may create a new folder: I choose its project in Singularidade.
- Start with frontmatter: tipo, atualizado (YYYY-MM-DD) and tags.
- Link notes with [[Note name]]; links between projects work. Every new note must link to at least one note that already exists, preferably the folder's main note.

Never:
- delete or move notes without showing me the list and getting my confirmation;
- change the original folders I added (they are only copied here) or the .cerebro folder;
- save passwords, API keys, tokens or personal data.

My task: [WRITE HERE what you want, for example: create notes on a topic, or organize what already exists]. If the task is unclear, ask before saving.

When you finish, list the files you created or changed, one per line.`;

const ES = ({ nome, pastas, soltas }) => `Vas a crear y editar notas Markdown en la carpeta de trabajo de Singularidade, un mapa 3D de notas. La página vuelve a leer la carpeta cada 10 segundos y muestra lo que guardes.

Dónde trabajar:
- La carpeta de trabajo se llama ${nome}: es la carpeta que contiene la subcarpeta oculta .cerebro. Trabaja solo en ella (si no estás dentro de ella, pídeme la ruta) y no busques singularidade.html.
- Carpetas de notas que existen hoy: ${pastas}. Antes de escribir, lista la carpeta y lee la nota principal de cada carpeta que vayas a tocar.
- Escribe en español.

Cómo funciona la carpeta:
- Cada subcarpeta de primer nivel es una carpeta de notas en el mapa. Yo agrupo las carpetas en proyectos; cada proyecto es un agujero negro. Las notas sueltas en la raíz forman el grupo ${soltas}.
- La nota principal de una carpeta tiene el nombre de la carpeta (Carpeta/Carpeta.md) y se convierte en la estrella. La primera nota con la etiqueta indice de un proyecto se convierte en su agujero negro.

En toda nota que crees o edites:
- Guarda solo archivos .md, dentro de la subcarpeta correcta. Puedes crear una carpeta nueva: yo elijo su proyecto en Singularidade.
- Empieza con frontmatter: tipo, atualizado (AAAA-MM-DD) y tags.
- Enlaza notas con [[Nombre de la nota]]; los enlaces entre proyectos funcionan. Toda nota nueva debe enlazar al menos una nota que ya exista, de preferencia la nota principal de la carpeta.

Nunca:
- borres ni muevas notas sin mostrarme la lista y que yo confirme;
- cambies las carpetas originales que añadí (solo se copian aquí) ni la carpeta .cerebro;
- guardes contraseñas, claves de API, tokens ni datos personales.

Mi tarea: [ESCRIBE AQUÍ lo que quieres, por ejemplo: crear notas sobre un tema, u organizar lo que ya existe]. Si la tarea no está clara, pregunta antes de guardar.

Al terminar, lista los archivos creados o modificados, uno por línea.`;

export const promptIA = { pt: PT, en: EN, es: ES }[idioma];
