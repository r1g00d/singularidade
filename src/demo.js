// Cofre de exemplo (ver pelo botão "Ver exemplo" da tela inicial). Notas fictícias, só para conhecer o mapa.
// Um conjunto por idioma: nomes de pasta e de nota mudam junto, para os links [[assim]] continuarem ligando.
import { idioma } from './i18n.js';

// dias: há quantos dias a nota foi mexida (no mapa, notas paradas há meses esfriam).
const nota = (caminho, tags, corpo, dias = 3) => ({ caminho, texto: `---\ntags: [${tags}]\n---\n${corpo}\n`, modificado: Date.now() - dias * 86400000 });

const PT = {
  reg: {
    projetos: [
      { id: 'demo-guia', nome: 'Comece aqui' },
      { id: 'demo-viagem', nome: 'Viagem ao Japão' },
      { id: 'demo-estudos', nome: 'Estudos' },
    ],
    pastas: { Guia: 'demo-guia', Roteiro: 'demo-viagem', Reservas: 'demo-viagem', Leituras: 'demo-estudos', Ideias: 'demo-estudos' },
  },
  notas: [
    nota('Guia/Guia.md', 'indice', '# Guia\nEste é um cofre de exemplo. Cada **projeto** é um buraco negro; as **pastas** dele giram em volta; cada **nota** é uma estrela ou planeta.\n\nVeja [[Navegar]], [[Notas e links]] e [[Compartilhar]].'),
    nota('Guia/Navegar.md', 'guia', '# Navegar\nArraste para girar, role o mouse para aproximar e use o botão do meio para andar. Clique numa nota para ler. Aperte `/` para buscar.\n\nVolte ao [[Guia]].'),
    nota('Guia/Notas e links.md', 'guia', '# Notas e links\nEscreva `[[Nome da nota]]` para ligar duas notas: a linha aparece no mapa. Veja o [[Roteiro]] da viagem como exemplo.'),
    nota('Guia/Compartilhar.md', 'guia', '# Compartilhar\nO menu **Exportar para compartilhar** gera um arquivo só de leitura, com download das notas. Voltar ao [[Guia]].'),
    nota('Roteiro/Roteiro.md', 'indice', '# Roteiro\nDez dias entre Tóquio e Quioto. Veja [[Dia 1 Tóquio]], [[Dia 5 Quioto]] e as [[Passagens]].', 5),
    nota('Roteiro/Dia 1 Tóquio.md', 'viagem', '# Dia 1 Tóquio\nChegada, hotel e um passeio por Shibuya. Próximo: [[Dia 5 Quioto]].', 40),
    nota('Roteiro/Dia 5 Quioto.md', 'viagem', '# Dia 5 Quioto\nTemplos de manhã, chá à tarde. Reserva em [[Hotel Quioto]].'),
    nota('Reservas/Passagens.md', 'viagem', '# Passagens\nIda e volta em abril. Voltar ao [[Roteiro]].', 130),
    nota('Reservas/Hotel Quioto.md', 'viagem', '# Hotel Quioto\nTrês noites perto da estação. Ver [[Dia 5 Quioto]].', 75),
    nota('Leituras/Leituras.md', 'indice', '# Leituras\nO que estou lendo. Começo por [[Sistemas simples]] e depois [[Ideias soltas]].'),
    nota('Leituras/Sistemas simples.md', 'estudo', '# Sistemas simples\nResumo do capítulo 1. Ligado a [[Ideias soltas]].', 200),
    nota('Ideias/Ideias soltas.md', 'ideia', '# Ideias soltas\nAnotações rápidas que depois viram projeto. Fonte: [[Sistemas simples]].', 400),
  ],
};

const EN = {
  reg: {
    projetos: [
      { id: 'demo-guia', nome: 'Start here' },
      { id: 'demo-viagem', nome: 'Trip to Japan' },
      { id: 'demo-estudos', nome: 'Studies' },
    ],
    pastas: { Guide: 'demo-guia', Itinerary: 'demo-viagem', Bookings: 'demo-viagem', Reading: 'demo-estudos', Ideas: 'demo-estudos' },
  },
  notas: [
    nota('Guide/Guide.md', 'indice', '# Guide\nThis is a sample vault. Each **project** is a black hole; its **folders** orbit around it; each **note** is a star or planet.\n\nSee [[Navigate]], [[Notes and links]] and [[Share]].'),
    nota('Guide/Navigate.md', 'guide', '# Navigate\nDrag to rotate, scroll to zoom and use the middle button to move around. Click a note to read it. Press `/` to search.\n\nBack to the [[Guide]].'),
    nota('Guide/Notes and links.md', 'guide', '# Notes and links\nWrite `[[Note name]]` to link two notes: the line shows up on the map. See the trip [[Itinerary]] as an example.'),
    nota('Guide/Share.md', 'guide', '# Share\nThe **Export to share** menu creates a read-only file, with note downloads. Back to the [[Guide]].'),
    nota('Itinerary/Itinerary.md', 'indice', '# Itinerary\nTen days between Tokyo and Kyoto. See [[Day 1 Tokyo]], [[Day 5 Kyoto]] and the [[Flights]].', 5),
    nota('Itinerary/Day 1 Tokyo.md', 'trip', '# Day 1 Tokyo\nArrival, hotel and a walk around Shibuya. Next: [[Day 5 Kyoto]].', 40),
    nota('Itinerary/Day 5 Kyoto.md', 'trip', '# Day 5 Kyoto\nTemples in the morning, tea in the afternoon. Booking at [[Hotel Kyoto]].'),
    nota('Bookings/Flights.md', 'trip', '# Flights\nRound trip in April. Back to the [[Itinerary]].', 130),
    nota('Bookings/Hotel Kyoto.md', 'trip', '# Hotel Kyoto\nThree nights near the station. See [[Day 5 Kyoto]].', 75),
    nota('Reading/Reading.md', 'indice', '# Reading\nWhat I am reading. I start with [[Simple systems]] and then [[Loose ideas]].'),
    nota('Reading/Simple systems.md', 'study', '# Simple systems\nSummary of chapter 1. Linked to [[Loose ideas]].', 200),
    nota('Ideas/Loose ideas.md', 'idea', '# Loose ideas\nQuick notes that later become a project. Source: [[Simple systems]].', 400),
  ],
};

const ES = {
  reg: {
    projetos: [
      { id: 'demo-guia', nome: 'Empieza aquí' },
      { id: 'demo-viagem', nome: 'Viaje a Japón' },
      { id: 'demo-estudos', nome: 'Estudios' },
    ],
    pastas: { Guía: 'demo-guia', Itinerario: 'demo-viagem', Reservas: 'demo-viagem', Lecturas: 'demo-estudos', Ideas: 'demo-estudos' },
  },
  notas: [
    nota('Guía/Guía.md', 'indice', '# Guía\nEsta es una bóveda de ejemplo. Cada **proyecto** es un agujero negro; sus **carpetas** giran a su alrededor; cada **nota** es una estrella o un planeta.\n\nMira [[Navegar]], [[Notas y enlaces]] y [[Compartir]].'),
    nota('Guía/Navegar.md', 'guia', '# Navegar\nArrastra para girar, usa la rueda para acercar y el botón central para desplazarte. Haz clic en una nota para leerla. Pulsa `/` para buscar.\n\nVuelve a la [[Guía]].'),
    nota('Guía/Notas y enlaces.md', 'guia', '# Notas y enlaces\nEscribe `[[Nombre de la nota]]` para enlazar dos notas: la línea aparece en el mapa. Mira el [[Itinerario]] del viaje como ejemplo.'),
    nota('Guía/Compartir.md', 'guia', '# Compartir\nEl menú **Exportar para compartir** genera un archivo de solo lectura, con descarga de las notas. Volver a la [[Guía]].'),
    nota('Itinerario/Itinerario.md', 'indice', '# Itinerario\nDiez días entre Tokio y Kioto. Mira [[Día 1 Tokio]], [[Día 5 Kioto]] y los [[Pasajes]].', 5),
    nota('Itinerario/Día 1 Tokio.md', 'viaje', '# Día 1 Tokio\nLlegada, hotel y un paseo por Shibuya. Siguiente: [[Día 5 Kioto]].', 40),
    nota('Itinerario/Día 5 Kioto.md', 'viaje', '# Día 5 Kioto\nTemplos por la mañana, té por la tarde. Reserva en [[Hotel Kioto]].'),
    nota('Reservas/Pasajes.md', 'viaje', '# Pasajes\nIda y vuelta en abril. Volver al [[Itinerario]].', 130),
    nota('Reservas/Hotel Kioto.md', 'viaje', '# Hotel Kioto\nTres noches cerca de la estación. Ver [[Día 5 Kioto]].', 75),
    nota('Lecturas/Lecturas.md', 'indice', '# Lecturas\nLo que estoy leyendo. Empiezo por [[Sistemas simples]] y luego [[Ideas sueltas]].'),
    nota('Lecturas/Sistemas simples.md', 'estudio', '# Sistemas simples\nResumen del capítulo 1. Enlazado con [[Ideas sueltas]].', 200),
    nota('Ideas/Ideas sueltas.md', 'idea', '# Ideas sueltas\nApuntes rápidos que luego se vuelven proyecto. Fuente: [[Sistemas simples]].', 400),
  ],
};

export const DEMO = { pt: PT, en: EN, es: ES }[idioma];
