# Merry Christmas 2026: experiência em ASCII

Um mini site de Natal em que uma árvore e uma rosa são desenhadas **caractere por caractere**, como se alguém estivesse escrevendo os desenhos em código, sob um céu estrelado animado.

Feito só com HTML5, CSS3 e JavaScript puro. Não usa frameworks, build, GIFs nem vídeos.

## Estrutura

```text
natalina/
├── index.html      # marcação das cenas, controles e áudio
├── style.css       # identidade visual, animações e responsividade
├── script.js       # geradores ASCII, diretor de cenas, céu em canvas, música
├── assets/
│   ├── SOBRE-O-AUDIO.txt         # instruções do áudio
│   └── christmas-ambient.mp3     # opcional: você adiciona
└── README.md
```

## Como executar localmente

Opção 1: abra o `index.html` direto no navegador (duplo clique). Tudo funciona assim.

Opção 2 (recomendada, porque simula a hospedagem real): rode um servidor estático na raiz do repositório.

```bash
# com Python
python -m http.server 8080

# ou com Node
npx serve . -l 8080
```

Depois, abra `http://localhost:8080`.

## Publicação

É um site 100% estático com o `index.html` na raiz do repositório. Não há comando de build:

- **Vercel**: importe o repositório com o Framework Preset **Other**, deixe o Root Directory vazio (raiz) e não preencha comando de build nem Output Directory.
- **Netlify**: arraste a pasta do projeto em <https://app.netlify.com/drop>.
- **GitHub Pages**: em *Settings → Pages*, escolha a branch `main` e a pasta `/ (root)`.
- **Cloudflare Pages**: deixe o diretório de saída como `/`, sem comando de build.

## Música

- A música só começa depois de um clique (botão **open** ou botão de música), seguindo as regras de reprodução automática dos navegadores.
- Se existir `assets/christmas-ambient.mp3`, esse arquivo toca em loop, com fade-in e fade-out.
- Se o arquivo **não** existir, o site toca uma caixinha de música sintetizada pelo próprio código (Web Audio API), com "Silent Night" (Franz Gruber, 1818, domínio público). Nada quebra.
- Use somente faixas livres de direitos (domínio público ou Creative Commons compatível).
- A música pausa quando a aba fica em segundo plano e volta quando a aba retorna.

## Experiência

1. **Abertura**: tela de convite sobre o céu estrelado.
2. **Árvore**: um "terminal" no canto digita `./draw --tree --lights --gifts`. A árvore é desenhada linha a linha, com os galhos, o festão dourado, as luzes, o tronco, os presentes e a neve no chão. A estrela do topo aparece por último, com uma explosão de brilhos. Em seguida as luzes acendem e piscam.
3. **Mensagem**: "Merry Christmas 2026" é escrita letra a letra e depois surge a frase de votos.
4. **Rosa**: pelo convite "there's one more thing →" ou pelo botão de troca de cena. O caule cresce de baixo para cima, as folhas se abrem e a flor desabrocha em espiral. Depois aparece "For You".

### Controles

| Botão | Função |
|---|---|
| replay | redesenha a cena atual do zero |
| rose / tree | alterna entre as duas cenas, com transição suave |
| music | liga/desliga a música |

### Efeitos de fundo (canvas)

- Estrelas em 3 camadas de profundidade, com piscar em velocidades diferentes, brilhos aleatórios e paralaxe que segue o mouse.
- Estrelas cadentes ocasionais.
- Neve com flocos próximos (desfocados) e distantes. A neve diminui na cena da rosa.
- Partículas luminosas flutuantes que se afastam suavemente do cursor.
- Rastro de brilhos que segue o mouse ou o dedo.
- Brilhos dourados (árvore) ou rosados (rosa) ao redor do desenho pronto.

## Responsividade e desempenho

- O tamanho da fonte dos desenhos é calculado em tempo real a partir da largura real dos caracteres da fonte monoespaçada. Assim, a árvore e a rosa nunca são cortadas e mantêm a proporção em qualquer tela.
- Enquanto o desenho é feito, ele ocupa a cena inteira. Quando a mensagem aparece, ele se acomoda suavemente para abrir espaço, sem sobreposição.
- Em celulares na horizontal, o desenho fica ao lado da mensagem.
- A quantidade de estrelas, neve e partículas se ajusta ao tamanho da tela. O canvas usa no máximo 2× de densidade de pixels e sprites pré-renderizados.
- Respeita `prefers-reduced-motion`: os desenhos aparecem prontos, sem neve, rastro, paralaxe nem piscadas.
- Respeita as áreas seguras do iPhone (`env(safe-area-inset-*)`).

## Personalização rápida

- **Textos**: em `index.html` (as letras são separadas automaticamente para a animação de escrita).
- **Cores**: no topo de `style.css` e nas classes `.g0–.g3` (verdes), `.r0–.r4` (rosa), `.light.*` (luzes).
- **Velocidade de desenho**: `duration` de cada cena em `script.js` (procure `scenes = {`).
- **Forma da árvore**: o array `tiers` em `buildTree()` (meia-largura inicial, meia-largura final e número de linhas de cada camada).
- **Fontes**: Great Vibes, Cormorant Garamond e JetBrains Mono, via Google Fonts. Sem internet, o site usa fontes do sistema equivalentes, e o alinhamento ASCII continua correto porque a largura do caractere é medida.
