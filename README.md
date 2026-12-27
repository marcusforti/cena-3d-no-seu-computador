# Vídeo 3D feito no seu computador

A cena do Reel, em código: o dono dorme, a mensagem chega e a Sheep responde. Você troca pelo seu negócio conversando com o Claude Code.

**Você precisa de:** Claude Code, Node.js 18 ou mais novo, ffmpeg e Google Chrome.

1. Baixe esta pasta e abra o Claude Code dentro dela.
2. Escreva: `usa a skill cena-3d e faz uma cena do meu negócio`
3. Responda às perguntas e aprove as imagens de teste. O vídeo sai em `video.mp4`.

Não usa crédito de IA de vídeo. O Claude Code usa o seu plano normal.

Quer só ver funcionando? `npm install` e depois `npm run video` (a casa) ou `npm run infinito` (o zoom que nunca acaba).

## Three.js ou C++?

É a mesma cena (`cena.mjs`), desenhada de dois jeitos:

| | Three.js | C++ |
|---|---|---|
| O que é | 3D que roda no navegador, dentro de site | linguagem de jogos e programas pesados; aqui, um programa que calcula o caminho da luz |
| Tempo por quadro (Mac M5 Pro) | 0,02 segundo | uns 7 segundos |
| 8 segundos de vídeo | menos de 1 minuto | uns 23 minutos |
| Onde testei | Mac | só em Mac com Apple Silicon |
| Comando | `npm run video` | `npm run preparar-cpp` (uma vez, precisa do Homebrew), `npm run teste-cpp` e `npm run cpp` |

Na dúvida, comece pelo Three.js.

A mascote Sheep é marca da Operação Forti e está aqui como exemplo. No seu vídeo, use a sua.
