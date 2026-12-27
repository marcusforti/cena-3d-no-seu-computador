---
name: cena-3d
description: Cria um vídeo 3D animado em código (Three.js), direto no computador da pessoa, sem gastar crédito de IA de vídeo. Use quando ela pedir "faz uma cena do meu negócio", "vídeo 3D", "animação 3D" ou "muda a cena".
---
# Cena 3D no computador

Fale em português simples. Faça uma pergunta por vez.

1. Confira `node -v` (18 ou mais novo), `ffmpeg -version` e o Google Chrome. Se faltar algo, diga o que é e peça o ok antes de instalar. Depois rode `npm install`.
2. Rode `npm run teste` e abra as imagens de `quadros-teste/`. Se saíram, o computador está pronto.
3. Pergunte qual é o negócio e qual história de 8 segundos ela quer contar: quem aparece, o que acontece e como termina.
4. Escreva a história em 4 momentos com o segundo de cada um e mostre antes de mexer no código.
5. Copie `cena.mjs` para `cena-original.mjs` e edite `cena.mjs`:
   - `criarCena()` monta objetos, cores e materiais. `animar(raiz, t)` move tudo. `CAM` é a câmera.
   - `pagina.html` usa `bal.sheepk`, `M.led`, `M.lampada`, `M.abajur` e `M.foneTela` para as luzes. Se tirar um deles da cena, tire a luz dele também.
   - A mascote Sheep é da Operação Forti. No vídeo da pessoa, troque pela mascote ou pelo produto dela.
6. Rode `npm run teste` e olhe cada imagem: nada atravessando outro objeto, nada cortado, texto longe do topo e do rodapé. Corrija e repita.
7. Só com o ok dela, rode `npm run video`. Sai `video.mp4`, vertical, 1080x1920, sem som.

Versão em C++ (opcional, testada só em Mac com Apple Silicon): `npm run preparar-cpp` uma vez, `npm run teste-cpp` para ver 2 quadros e `npm run cpp` para o vídeo. A luz fica mais real, mas demora: 8 segundos de cena levaram uns 23 minutos num M5 Pro.

## Zoom infinito
`npm run teste-infinito` e `npm run infinito`. A câmera sai da casa, passa pela rua e pela cidade, atravessa o globo e volta ao começo.
- `mundo.mjs` monta rua, lojas, cidade e globo. Para trocar os negócios, mude a lista que começa em `['OFICINA', ...]` e o desenho de cada um em `lojas`.
- `S` é o tamanho do globo e `D` é o lugar dele em cima do Mac mini. Se mexer na mesa, ajuste `D`.
- `tempo`, `elev`, `azi`, `peso` e `alto` são o caminho da câmera. O primeiro e o último valor de cada um têm que continuar combinando, senão o ciclo não fecha.
- Confira o fechamento: o quadro 480 tem que sair igual ao quadro 0.
