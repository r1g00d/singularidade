# Singularidade

Suas notas em Markdown num mapa 3D. Cada **projeto** vira um buraco negro, as **pastas** giram em volta dele e cada **nota** é uma estrela ou um planeta, ligadas pelos `[[links]]` que você já escreve.

![Singularidade mostrando três projetos](docs/captura.jpg)

Eu queria navegar pelas minhas notas sem abrir um app pesado e sem mandar nada para a nuvem. Saiu isto: **um único arquivo HTML**, que roda direto no navegador e não fala com nenhum servidor.

## O que dá para fazer

- Ler suas notas, seguir os links e achar qualquer uma pela busca (a tecla `/` abre o campo).
- Mapa 2D (tecla `M`): achata o cosmos numa vista de cima, com os nomes sempre à mostra. A tecla `L` abre a lista de notas da mais recente para a mais antiga.
- Organizar em **projetos**: arraste uma pasta de um projeto para outro, ou use o botão Mover.
- **Escrever notas**, inserir arquivos `.md`, criar pastas novas, **renomear** projeto, pasta e nota (os links são ajustados) e **editar** o texto sem sair do mapa.
- Escolher qual nota é o **centro** de cada projeto e **excluir** nota, pasta ou projeto (sempre com confirmação; nota e pasta vão para a **Lixeira** e dá para restaurar; excluir projeto não apaga as pastas).
- Adicionar pastas de qualquer lugar do computador: elas são **copiadas** para a sua pasta de trabalho e o original nunca é alterado.
- Deixar uma IA criar notas na pasta de trabalho: em até 10 segundos elas aparecem no mapa.
- **Revisar notas**: aponta notas vazias, links quebrados e notas soltas.
- **Ver exemplo** na tela inicial, para conhecer o mapa sem ter notas.
- **Exportar para compartilhar**: gera um arquivo só de leitura com as pastas que você marcar. Quem abrir vê o mapa e baixa cada nota em `.md`, sem editar. Publicado num site (GitHub Pages, Netlify), vira link; para exigir login, ponha o site atrás de senha ou acesso por e-mail (por exemplo Cloudflare Access).
- **Modo leve automático** quando a tela fica lenta.
- **Modo TV**: a câmera passa sozinha de projeto em projeto e de pasta em pasta, com a tela limpa (`Esc` sai).

## Como usar

Você precisa do **Chrome ou Edge** (ou outro navegador baseado em Chromium), porque o app usa a API de pastas do navegador.

1. Baixe o `singularidade.html` na [página de releases](../../releases) (ou gere o seu, veja abaixo).
2. Crie uma pasta vazia para ser a **pasta de trabalho** e coloque o arquivo dentro dela.
3. Abra o arquivo no navegador e escolha essa pasta quando ele pedir.
4. Clique em **Adicionar pasta** para trazer suas notas e escolha o projeto delas.

Na próxima vez, o navegador lembra da pasta e basta um clique para liberar de novo.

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

## Gerar o arquivo você mesmo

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
