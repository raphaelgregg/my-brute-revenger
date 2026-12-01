# my-brute-revenger

Recriação jogável (single-player, 100% no navegador) do LaBrute / My Brute, baseada na análise de um HAR de `brute.eternaltwin.org`.

O visual segue o estilo de pergaminho do jogo original (banner com título, abas, painéis creme com bordas marrons), com arte e ícones próprios. As fontes vêm do Google Fonts; sem internet, o jogo usa fontes do sistema.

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
2. Em **Arena**, escolha o **modo de luta** e um oponente, e clique em **Lutar** (6 lutas por dia, configurável).
   - **Manual** (padrão): a cada turno seu você escolhe a ação, e a luta espera a sua decisão. Ganha XP extra na vitória.
     - **Atacar** com a arma que escolher (ou punhos)
     - **Golpe forte**: +60% de dano, mas erra mais e demora a se recuperar (recarga de 2 turnos)
     - **Defender**: o próximo golpe recebido causa só 40% do dano, com mais chance de bloquear e contra-atacar
     - **Esquivar**: +45% de esquiva contra o próximo golpe (recarga de 2 turnos)
     - **Poção**: recupera 30% da vida, uma vez por luta
     - Atalhos: teclas **1–5** escolhem a ação e **W** troca de arma.
     - Sair da luta no meio (trocar de aba, fechar a página) conta como derrota.
   - **Automático**: o bruto luta sozinho, com replay animado.
3. Vitória dá 2 XP e derrota 1 XP. Ao juntar XP suficiente, escolha entre duas opções de level-up (atributo, arma ou skill).
4. Durante a luta você pode mudar a **velocidade** (1x/2x/4x) ou **pular** para o resultado. Há efeitos sonoros gerados no navegador (botão **Som** para ligar/desligar).
5. Em **Célula** você vê atributos, armas, skills e histórico. **Novo bruto** cria outro personagem.

6. **Ranking**: veja sua posição entre brutos rivais fictícios (guardados só neste navegador).
7. **Personalizar**: troque nome, tom de pele, roupa (camiseta, armadura, colete, túnica, gladiador) e sua cor, acessório (faixa, óculos, elmo com chifres, tapa-olho, barba), 6 penteados e cor do cabelo, com pré-visualização.
8. **Admin**: edite as regras do jogo (lutas por dia, XP, oponentes, dano, etc.), reponha lutas, exclua brutos e exporte/importe o save. Não há autenticação, pois o jogo roda só no navegador.

## Onde os dados são salvos
Tudo fica no `localStorage` do navegador (sem servidor):
- `mybrute.v1`: brutos, bruto atual e oponentes
- `mybrute.rules.v1`: regras definidas no Admin

O save é por navegador e por endereço: `file://`, `localhost:8000` e outro navegador têm saves separados. Limpar os dados do site apaga tudo. Use **Admin > Exportar JSON** para fazer backup ou mover o save.

## Testes
```bash
node tests/engine.test.js   # motor do jogo (sem dependências)
node tests/e2e.js           # ponta a ponta no navegador (requer: npm i -D playwright)
```

## Estrutura
- `index.html` — página principal
- `src/data.js` — armas e skills extraídas do bundle do HAR
- `src/engine.js` — regras, validação de dados, brutos, level-up e combate (lutas passo a passo, ações do jogador)
- `tests/` — testes do motor e teste de ponta a ponta
- `src/audio.js` — efeitos sonoros (WebAudio)
- `src/sprite.js` — desenho dos lutadores e das armas em canvas
- `src/ui.js` / `src/style.css` — interface, personalização, admin e replay em canvas

## Limitações
Fórmulas de HP/XP e a matemática do combate são aproximações. Só parte das skills tem efeito implementado (ver `SKILL_INFO` em `src/engine.js`). Não há pets, clãs, torneios nem contas online. A arte é própria; os assets originais não foram copiados.
