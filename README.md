# my-brute-revenger

Recriação jogável (single-player, 100% no navegador) do LaBrute / My Brute, baseada na análise de um HAR de `brute.eternaltwin.org`.

## Requisitos
Apenas um navegador moderno (Chrome, Firefox, Edge, Safari). Não há dependências, build nem backend.

## Como executar

**Opção 1 — abrir direto:** dê dois cliques em `index.html` (ou arraste para o navegador).

**Opção 2 — servidor local (opcional):**

```bash
git clone https://github.com/raphaelgregg/my-brute-revenger.git
cd my-brute-revenger
python3 -m http.server 8000
```

Depois acesse http://localhost:8000.

## Como jogar
1. Digite um nome (mín. 3 caracteres) e clique em **Criar**. Os atributos iniciais são sorteados.
2. Em **Arena**, escolha um oponente e clique em **Lutar** (6 lutas por dia). O combate é automático, com replay animado.
3. Vitória dá 2 XP e derrota 1 XP. Ao juntar XP suficiente, escolha entre duas opções de level-up (atributo, arma ou skill).
4. Em **Célula** você vê atributos, armas, skills e histórico. **Novo bruto** cria outro personagem.

O progresso fica no `localStorage` do navegador; limpar os dados do site apaga o save.

## Estrutura
- `index.html` — página principal
- `src/data.js` — armas e skills extraídas do bundle do HAR
- `src/engine.js` — brutos, level-up e simulação de combate
- `src/ui.js` / `src/style.css` — interface e replay em canvas

## Limitações
Fórmulas de HP/XP e a matemática do combate são aproximações. Só parte das skills tem efeito implementado (ver `SKILL_INFO` em `src/engine.js`). Não há pets, clãs, torneios nem contas online. A arte é própria; os assets originais não foram copiados.
