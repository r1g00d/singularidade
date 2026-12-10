// Pedido que a pessoa cola na IA dela: um texto por idioma (nomes de arquivo, tag e chaves do frontmatter ficam como estão).
import { idioma } from '../i18n.js';

const PT = ({ nome, pastas, soltas }) => `Você vai criar e editar notas Markdown na pasta de trabalho da Singularidade, um mapa 3D de notas. A página relê a pasta a cada 10 segundos e mostra o que você gravar.

Onde trabalhar:
- Caminho da pasta de trabalho: [COLE AQUI o caminho completo]. Ela se chama ${nome} e contém a subpasta oculta .cerebro. Trabalhe só dentro desse caminho. Se ele não existir ou não tiver a pasta .cerebro, pare e me avise; não crie a pasta de trabalho em outro lugar. Não procure o singularidade.html.
- Pastas de notas que existem hoje: ${pastas}. Antes de escrever, liste a pasta e leia a nota principal de cada pasta que for tocar. Se já houver nota sobre o assunto, edite essa em vez de criar outra.
- Escreva no idioma das notas que já existem; se não houver nenhuma, em português do Brasil.

Como a pasta funciona:
- Cada subpasta de primeiro nível é uma pasta de notas no mapa. Eu agrupo as pastas em projetos; cada projeto é um buraco negro. Notas soltas na raiz formam o grupo ${soltas}.
- A nota principal de uma pasta tem o nome da pasta (Pasta/Pasta.md) e vira a estrela. A nota com a tag indice é preferida como centro do projeto.
- A página só lê arquivos .md de até 2 MB e ignora pastas que começam com ponto e node_modules.

Em toda nota que você criar ou editar:
- Grave só arquivos .md, dentro da subpasta certa. Pode criar pasta nova: eu escolho o projeto dela na Singularidade.
- O nome do arquivo é o título da nota: até 80 caracteres, sem \\ / : * ? " < > | e sem ponto ou espaço no fim.
- Comece com este frontmatter (data de hoje em AAAA-MM-DD; tags entre colchetes):
---
tipo: nota
atualizado: AAAA-MM-DD
tags: []
---
- Ligue notas com [[Nome do arquivo sem .md]]; links entre projetos funcionam. Evite o mesmo nome de nota em duas pastas: o link vai para a primeira que a página achar. Toda nota nova precisa ligar a pelo menos uma nota que já existe, de preferência a nota principal da pasta.

Nunca:
- apague ou mova notas sem me mostrar a lista e eu confirmar;
- altere as pastas originais que adicionei (elas só são copiadas para cá) nem a pasta .cerebro;
- grave senhas, chaves de API, tokens ou dados pessoais.

Minha tarefa: [ESCREVA AQUI o que você quer, por exemplo: criar notas sobre um tema, ou organizar o que já existe]. Se a tarefa não estiver clara, pergunte antes de gravar.

Se você não consegue gravar arquivos, mostre cada nota num bloco de código, com o caminho (Pasta/Nota.md) logo acima, para eu salvar à mão. Ao terminar, liste os arquivos criados ou alterados, um por linha.`;

const EN = ({ nome, pastas, soltas }) => `You will create and edit Markdown notes in the Singularidade working folder, a 3D map of notes. The page rereads the folder every 10 seconds and shows what you save.

Where to work:
- Working folder path: [PASTE the full path HERE]. It is called ${nome} and contains the hidden subfolder .cerebro. Work only inside that path. If it does not exist or has no .cerebro folder, stop and tell me; do not create the working folder somewhere else. Do not look for singularidade.html.
- Note folders that exist today: ${pastas}. Before writing, list the folder and read the main note of every folder you will touch. If a note on the topic already exists, edit it instead of creating another.
- Write in the language of the notes that already exist; if there are none, in English.

How the folder works:
- Each first-level subfolder is a note folder on the map. I group the folders into projects; each project is a black hole. Loose notes in the root form the group ${soltas}.
- The main note of a folder has the folder's name (Folder/Folder.md) and becomes the star. A note with the tag indice is preferred as the center of the project.
- The page only reads .md files up to 2 MB and ignores folders that start with a dot and node_modules.

In every note you create or edit:
- Save only .md files, inside the right subfolder. You may create a new folder: I choose its project in Singularidade.
- The file name is the note title: up to 80 characters, without \\ / : * ? " < > | and with no dot or space at the end.
- Start with this frontmatter (today's date as YYYY-MM-DD; tags in square brackets):
---
tipo: nota
atualizado: YYYY-MM-DD
tags: []
---
- Link notes with [[File name without .md]]; links between projects work. Avoid the same note name in two folders: the link goes to the first one the page finds. Every new note must link to at least one note that already exists, preferably the folder's main note.

Never:
- delete or move notes without showing me the list and getting my confirmation;
- change the original folders I added (they are only copied here) or the .cerebro folder;
- save passwords, API keys, tokens or personal data.

My task: [WRITE HERE what you want, for example: create notes on a topic, or organize what already exists]. If the task is unclear, ask before saving.

If you cannot save files, show each note in a code block, with the path (Folder/Note.md) right above it, so I can save it by hand. When you finish, list the files you created or changed, one per line.`;

const ES = ({ nome, pastas, soltas }) => `Vas a crear y editar notas Markdown en la carpeta de trabajo de Singularidade, un mapa 3D de notas. La página vuelve a leer la carpeta cada 10 segundos y muestra lo que guardes.

Dónde trabajar:
- Ruta de la carpeta de trabajo: [PEGA AQUÍ la ruta completa]. Se llama ${nome} y contiene la subcarpeta oculta .cerebro. Trabaja solo dentro de esa ruta. Si no existe o no tiene la carpeta .cerebro, detente y avísame; no crees la carpeta de trabajo en otro lugar. No busques singularidade.html.
- Carpetas de notas que existen hoy: ${pastas}. Antes de escribir, lista la carpeta y lee la nota principal de cada carpeta que vayas a tocar. Si ya existe una nota sobre el tema, edítala en vez de crear otra.
- Escribe en el idioma de las notas que ya existen; si no hay ninguna, en español.

Cómo funciona la carpeta:
- Cada subcarpeta de primer nivel es una carpeta de notas en el mapa. Yo agrupo las carpetas en proyectos; cada proyecto es un agujero negro. Las notas sueltas en la raíz forman el grupo ${soltas}.
- La nota principal de una carpeta tiene el nombre de la carpeta (Carpeta/Carpeta.md) y se convierte en la estrella. Una nota con la etiqueta indice se prefiere como centro del proyecto.
- La página solo lee archivos .md de hasta 2 MB e ignora las carpetas que empiezan con punto y node_modules.

En toda nota que crees o edites:
- Guarda solo archivos .md, dentro de la subcarpeta correcta. Puedes crear una carpeta nueva: yo elijo su proyecto en Singularidade.
- El nombre del archivo es el título de la nota: hasta 80 caracteres, sin \\ / : * ? " < > | y sin punto ni espacio al final.
- Empieza con este frontmatter (fecha de hoy como AAAA-MM-DD; tags entre corchetes):
---
tipo: nota
atualizado: AAAA-MM-DD
tags: []
---
- Enlaza notas con [[Nombre del archivo sin .md]]; los enlaces entre proyectos funcionan. Evita el mismo nombre de nota en dos carpetas: el enlace va a la primera que encuentre la página. Toda nota nueva debe enlazar al menos una nota que ya exista, de preferencia la nota principal de la carpeta.

Nunca:
- borres ni muevas notas sin mostrarme la lista y que yo confirme;
- cambies las carpetas originales que añadí (solo se copian aquí) ni la carpeta .cerebro;
- guardes contraseñas, claves de API, tokens ni datos personales.

Mi tarea: [ESCRIBE AQUÍ lo que quieres, por ejemplo: crear notas sobre un tema, u organizar lo que ya existe]. Si la tarea no está clara, pregunta antes de guardar.

Si no puedes guardar archivos, muestra cada nota en un bloque de código, con la ruta (Carpeta/Nota.md) justo encima, para que yo la guarde a mano. Al terminar, lista los archivos creados o modificados, uno por línea.`;

export const promptIA = { pt: PT, en: EN, es: ES }[idioma];
