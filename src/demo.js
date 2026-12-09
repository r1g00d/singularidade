// Cofre de exemplo (ver pelo botão "Ver exemplo" da tela inicial). Notas fictícias, só para conhecer o mapa.

// dias: há quantos dias a nota foi mexida (no mapa, notas paradas há meses esfriam).
const nota = (caminho, tags, corpo, dias = 3) => ({ caminho, texto: `---\ntags: [${tags}]\n---\n${corpo}\n`, modificado: Date.now() - dias * 86400000 });

export const DEMO = {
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
