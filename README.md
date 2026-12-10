# Singularidade

Suas notas em Markdown num mapa 3D. Cada **projeto** vira um buraco negro, as **pastas** giram em volta dele e cada **nota** é uma estrela ou um planeta, ligadas pelos `[[links]]` que você já escreve.

![Singularidade mostrando três projetos](docs/telas/mapa-3d.jpg)

## Abrir

### [Abrir a Singularidade](https://r1g00d.github.io/singularidade/)

Use no **Chrome ou Edge**, no computador. Não precisa baixar nem instalar nada.

1. Abra o link. O mapa de exemplo já aparece.
2. Clique em **Começar do zero** (ou em **Abrir minha pasta de notas**, se já tiver notas em `.md`).
3. Pronto. Suas notas ficam no seu computador e nada é enviado.

Quer um ícone no computador? Clique em **Instalar como app**. Sem internet? Baixe o `singularidade.html` na [página de releases](../../releases): abre com dois cliques, só que sem instalar e sem atualização automática.

Firefox, Safari e celular mostram o exemplo e abrem pastas só para leitura. Para escrever notas, use o Chrome ou o Edge.

Eu queria navegar pelas minhas notas sem abrir um app pesado e sem mandar nada para a nuvem. Saiu isto: **um único arquivo HTML**, que roda direto no navegador e não fala com nenhum servidor.

## O que dá para fazer

- Ler suas notas, seguir os links e achar qualquer uma pela busca (a tecla `/` abre o campo).
- Modo 2D (tecla `M`): achata o cosmos numa vista de cima, com os nomes sempre à mostra. A tecla `L` abre a lista de notas da mais recente para a mais antiga.
- Organizar em **projetos**: arraste uma pasta de um projeto para outro, ou use o botão Mover.
- **Escrever notas**, importar notas `.md`, criar pastas novas, **renomear** projeto, pasta e nota (os links são ajustados) e **editar** o texto sem sair do mapa.
- Escolher qual nota é o **centro** de cada projeto e **excluir** nota, pasta ou projeto (sempre com confirmação; nota e pasta vão para a **Lixeira** e dá para restaurar; excluir projeto não apaga as pastas).
- Adicionar pastas de qualquer lugar do computador: elas são **copiadas** para a sua pasta de trabalho e o original nunca é alterado.
- Deixar uma IA criar notas na pasta de trabalho: em até 10 segundos elas aparecem no mapa.
- **Revisar notas**: aponta notas vazias, links quebrados e notas soltas.
- **Ver exemplo** na tela inicial, para conhecer o mapa sem ter notas.
- **Exportar para compartilhar**: gera um arquivo só de leitura com as pastas que você marcar. Quem abrir vê o mapa e baixa cada nota em `.md`, sem editar. Publicado num site (GitHub Pages, Netlify), vira link; para exigir login, ponha o site atrás de senha ou acesso por e-mail (por exemplo Cloudflare Access).
- **Três idiomas**: português, English e español. O botão PT·EN·ES fica na barra de baixo; na primeira visita vale o idioma do navegador.
- **Modo leve automático** quando a tela fica lenta.
- **Modo TV**: a câmera passa sozinha de projeto em projeto e de pasta em pasta, com a tela limpa (`Esc` sai).

## Como usar

Você precisa do **Chrome ou Edge** (ou outro navegador baseado em Chromium), porque o app usa a API de pastas do navegador.

O app é o arquivo único `singularidade.html`. Quem usa o link acima não precisa dele; para trabalhar offline, baixe-o na [página de releases](../../releases) ou gere o seu (veja "Para desenvolvedores" no fim).

São três pastas diferentes, e é fácil confundir:

| Pasta | O que é |
| --- | --- |
| **Repositório** | O código, que você clona só para gerar o arquivo. Não é onde ficam suas notas. |
| **Pasta de trabalho** | Uma pasta **vazia, criada por você**, em qualquer lugar. É onde o app guarda as cópias das suas notas e o que ele grava (`.cerebro/`). Pode ficar fora do repositório. |
| **Pastas de origem** | Onde suas notas estão hoje (um cofre do Obsidian, uma pasta de documentos). **Nunca são alteradas.** |

Passo a passo:

1. Crie a pasta de trabalho e coloque o `singularidade.html` dentro dela.
2. Abra o arquivo no navegador e escolha a pasta de trabalho quando ele pedir.
3. Clique em **Adicionar pasta** e escolha uma pasta de origem. O app **copia** os `.md` dela para uma subpasta da pasta de trabalho e pergunta de qual projeto ela faz parte.
4. Repita o passo 3 para cada pasta de notas que quiser ver no mapa.

**Sem notas ainda?** Na tela inicial, **Começar do zero** abre o seletor de pastas em Documentos: escolha ou crie uma pasta vazia (o seletor tem o botão de nova pasta). O app pergunta o nome da primeira pasta de notas e do projeto, cria a pasta e a nota principal, e daí em diante cada pasta e cada nota que você criar pelo Menu vira um arquivo `.md` de verdade nessa pasta. **Ver exemplo** mostra o mapa só para conhecer, sem gravar nada.

Depois disso, o app relê a pasta de trabalho a cada 10 segundos. Se uma nota mudar na origem e você não a tiver editado na cópia, a cópia é atualizada. Se mudou dos dois lados, o app avisa que divergiu e não sobrescreve nada.

Na próxima vez, o navegador lembra da pasta de trabalho e basta um clique para liberar de novo.

### Instalar como aplicativo

Se o repositório estiver publicado no GitHub Pages, abra o endereço no Chrome ou Edge e clique em **Instalar** (ícone na barra de endereço, ou menu, Instalar Singularidade). O app ganha atalho e janela própria, abre sem internet e se atualiza sozinho a cada publicação. As notas continuam na pasta de trabalho do seu computador: o Pages só entrega o código.

Para quem mantém o repositório: em Settings, Pages, escolha **GitHub Actions** como fonte; o fluxo em `.github/workflows/pages.yml` gera e publica o app a cada push na `main`. Para testar localmente, rode `npm run pwa` e sirva a pasta `dist/pwa` por http (o navegador só instala de `https` ou `localhost`).

### Atalhos

| Ação | Como |
| --- | --- |
| Girar | arrastar com o botão esquerdo |
| Aproximar e afastar | rodinha |
| Andar pelo espaço | arrastar com o clique da rodinha (ou o botão direito) |
| Buscar nota | `/` |
| Fechar nota ou voltar à visão geral | `Esc` |

Em computador mais fraco, use **Modo leve**: a imagem continua em alta definição, mas com menos estrelas no céu, menos partículas caindo no buraco negro e menos estrelas pulsando.

## Privacidade

- Nada sai da sua máquina: a página bloqueia qualquer conexão externa e não usa analytics.
- Suas notas são lidas por você, no navegador. Para compartilhar o app com alguém, mande **só o `singularidade.html`**, nunca a pasta de trabalho (ela tem suas notas).
- O app guarda o agrupamento em projetos em `.cerebro/projetos.json`, dentro da pasta de trabalho.

## Para desenvolvedores: gerar o arquivo você mesmo

Precisa de [Node.js](https://nodejs.org) 18 ou mais novo.

```bash
git clone https://github.com/r1g00d/singularidade.git
cd singularidade
npm install
npm run build
```

O resultado fica em `dist/singularidade.html`.

O código está em `src/`: `main.js` cuida da tela, `cena.js` da cena 3D, `singularidade.js` dos buracos negros, `espaco.js` do fundo, `cofre.js` de ler e gravar na pasta, `grafo.js` dos links e `projetos.js` do agrupamento.

## Limitações

- Só Chromium. No Firefox e no Safari dá para abrir uma pasta uma vez, sem atualização automática e sem as funções de gravar.
- Notas acima de 2 MB são ignoradas.
- Editar uma nota troca o arquivo inteiro; se ele mudou no disco enquanto você editava, o app avisa e deixa você escolher sobrescrever. `Ctrl+S` salva e `Esc` cancela a edição.

## Créditos

Feito por Joao V. Rigo. Usa [three.js](https://threejs.org) (MIT) e a fonte [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch) (SIL OFL), ambas embutidas no arquivo final.

Licença [MIT](LICENSE).
