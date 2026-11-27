# my-brute-revenger

Recriação jogável (single-player, 100% no navegador) do LaBrute / My Brute, baseada na análise de um HAR de `brute.eternaltwin.org`.

## Como jogar
Abra `index.html` no navegador (nenhum build ou servidor necessário). O progresso fica no `localStorage`.

- **Célula**: atributos, armas, skills, histórico.
- **Arena**: 6 lutas por dia contra brutos gerados; replay animado em canvas.
- **Level-up**: ao juntar XP, escolha entre duas opções (atributo, arma ou skill).

## Dados do jogo
`src/data.js` contém as 26 armas (dano, tempo, bloqueio, etc.) e as 54 skills com suas probabilidades, extraídas do bundle JS do HAR. Fórmulas de HP/XP e a matemática do combate são aproximações; apenas parte das skills tem efeito implementado (ver `SKILL_INFO` em `src/engine.js`).

Arte própria e simples: os assets originais não foram copiados.
