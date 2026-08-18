# CLAUDE.md

Este arquivo é o guia de contexto persistente do projeto. Leia-o antes de qualquer
tarefa neste repositório e mantenha-o atualizado sempre que uma decisão de arquitetura
mudar.

## Visão geral do projeto

Aplicação web de simulado (mock test) para a prova de regras de trânsito do Japão.
Roda inteiramente no front-end (sem backend), com dois modos de simulado e suporte
a três idiomas.

- **Simulado Simples**: 95 perguntas sorteadas a cada tentativa, balanceadas por
  dificuldade e tipo, replicando o formato da prova real (aprovação com 90/95 acertos).
- **Simulado Completo**: todas as perguntas do banco, em ordem embaralhada.
- **Idiomas**: Português, Inglês e Tagalog — tanto da interface quanto das perguntas.
- **Resultado**: modal ao final mostrando pontuação, aprovado/reprovado e a lista de
  perguntas erradas com a referência de página do livreto original.

Não construa nada que dependa de servidor, autenticação ou banco de dados externo.
Tudo é estático: os dados de perguntas são arquivos JSON versionados no próprio repo.

## Stack e comandos

- React + TypeScript + Vite
- Tailwind CSS
- Vitest + React Testing Library para testes
- ESLint + Prettier para padronização de código
- Gerenciador de pacotes: npm

Comandos esperados no `package.json` (crie-os já no scaffold inicial):

```bash
npm run dev             # ambiente de desenvolvimento
npm run build            # build de produção
npm run preview          # servir o build localmente
npm run lint              # eslint
npm run format            # prettier --write
npm run test               # vitest
npm run test:watch         # vitest em watch mode
npm run generate-data      # regenera questions.pt.json e questions.en.json
```

Nenhuma tarefa é considerada concluída se `npm run lint` e `npm run test` não
passarem limpos.

## Estrutura de pastas (alvo)

```
src/
  components/       # componentes de UI reutilizáveis e "burros" (sem lógica de negócio)
  features/
    setup/           # tela inicial: escolha de idioma e modo
    quiz/            # motor do simulado: seleção de perguntas, tela de pergunta, progresso
    results/         # modal de resultado
  data/
    questions.pt.json
    questions.en.json
    questions.tl.json
  locales/
    ui.pt.json
    ui.en.json
    ui.tl.json
  lib/
    selectQuestions.ts   # algoritmo puro de seleção/balanceamento (sem React)
    scoring.ts            # cálculo de pontuação e aprovação
    i18n.ts               # helpers de idioma
  types/
    question.ts
  App.tsx
  main.tsx
tests/
  lib/
    selectQuestions.test.ts
    scoring.test.ts
```

A lógica de seleção de perguntas e de pontuação deve viver em funções puras dentro de
`src/lib`, sem nenhuma dependência de React, para ser fácil de testar isoladamente.
Componentes de UI apenas chamam essas funções — nunca reimplementam a lógica dentro de
um componente.

## Modelo de dados

O banco usa uma união discriminada em `categoria`. `src/types/question.ts` exporta:

```ts
type DifficultyLevel = 'Facil' | 'Medio' | 'Dificil';
type QuestionType = 'Padrao' | 'Pegadinha';

interface GeralQuestion {
  id: number;
  categoria: 'geral';
  capitulo: string;            // traduzido no idioma do arquivo
  paginaReferencia: string;    // página do livreto — não traduzir
  pergunta: string;            // traduzido no idioma do arquivo
  respostaCorreta: boolean;    // idêntico nos 3 arquivos
  nivelDificuldade: DifficultyLevel;
  tipo: QuestionType;
}

interface SignQuestion {
  id: number;                  // sempre > 10000 (offset para evitar colisão com IDs geral)
  categoria: 'sign';
  capitulo: string;            // traduzido no idioma do arquivo
  paginaReferencia: string;    // vazio ('') para perguntas de sinalização
  pergunta: string;            // traduzido no idioma do arquivo
  imageUrl: string;            // URL da imagem (local ou remota) — igual nos 3 arquivos
  alternativas: string[];      // 3 alternativas, traduzidas no idioma do arquivo
  respostaCorretaIndex: number; // índice da alternativa correta — idêntico nos 3 arquivos
  nivelDificuldade: DifficultyLevel;
  tipo: QuestionType;
}

type Question = GeralQuestion | SignQuestion;
```

**Perguntas `geral`** são Verdadeiro/Falso — o quiz exibe dois botões (V/F) e a
resposta do usuário é `boolean`. Fontem: `mock_test_regras_transito.json`.

**Perguntas `sign`** são múltipla escolha com 3 alternativas — o quiz exibe a
imagem da placa acima do enunciado e 3 botões de alternativa; a resposta do usuário
é o índice selecionado (`number`). Fonte: `signs_questions.json`. IDs começam em
10001 (offset +10000 para não colidir com IDs geral, que chegam a ~583).

**Não hardcode contagens** de nenhum dos dois grupos — ambos crescem com o tempo.

### Geração dos arquivos de dados

`scripts/generate-data.mjs` (executado com `npm run generate-data`) combina as duas
fontes e produz `src/data/questions.pt.json` e `src/data/questions.en.json`:

- Lê `mock_test_regras_transito.json` (filtra `categoria === 'geral'`)
- Lê o `questions.en.json` existente para traduções EN das perguntas geral (por ID)
- Lê `signs_questions.json` para as perguntas de sinalização (todas as entradas)
- Normaliza enums acentuados: `Fácil→Facil`, `Médio→Medio`, `Difícil→Dificil`, `Padrão→Padrao`
- Aplica o mesmo embaralhamento de alternativas em PT e EN, garantindo que
  `respostaCorretaIndex` seja idêntico nos dois arquivos
- Perguntas geral sem tradução EN são ignoradas com `console.warn`

## Imagens de placas (perguntas `categoria: 'sign'`)

Cada pergunta `sign` traz o campo `imageUrl` diretamente no JSON gerado. O quiz lê
`question.imageUrl` — não há lookup separado em tempo de execução. A imagem é exibida
acima do enunciado e das alternativas.

**Onde `imageUrl` é definido:** no arquivo-fonte `signs_questions.json`, campo
`reference`, por entrada. O `generate-data.mjs` copia esse valor para `imageUrl` em
ambos os arquivos de idioma (PT e EN). Para adicionar ou corrigir a imagem de uma
pergunta, edite `signs_questions.json` e re-execute `npm run generate-data`.

**Formas válidas para `reference`:**

1. **Link direto para o Wikimedia Commons** — use o redirecionamento estável:
   `https://commons.wikimedia.org/wiki/Special:FilePath/Japan_road_sign_303.svg`
   (troque `/wiki/File:` por `/wiki/Special:FilePath/`). A URL de página HTML do Commons
   (`/wiki/File:...`) não funciona em `<img src>`.
   Trade-off: introduz dependência de rede; o app deixa de funcionar 100% offline para
   essa pergunta. Se offline total for requisito futuro, migre para arquivo local.

2. **Arquivo local** — salve o SVG/PNG em `src/assets/signs/` e coloque o nome do
   arquivo em `reference` (ex.: `"b1.png"`). O componente resolve via `import.meta.glob`
   em tempo de build.

Se `imageUrl` estiver vazio ou a imagem falhar ao carregar (`onError`), o componente
exibe um placeholder neutro — nunca quebra a tela. Trate imagens ausentes como o
estado normal; o placeholder é o estado padrão até que a imagem seja adicionada.

`src/assets/signs/index.ts` existe apenas para a ferramenta de dev (`SignPreview`);
o quiz principal não o usa.

Nem toda pergunta `sign` corresponde a uma placa única e exata do livreto (algumas
descrevem um grupo de placas). Ao produzir a imagem, priorize clareza da
forma/cor/símbolo descrito no enunciado em vez de exatidão fotográfica.

### Fonte das imagens de placas

As placas de trânsito japonesas têm seu desenho definido por uma portaria do governo
(道路標識、区画線及び道路標示に関する命令). Pelo Artigo 13 da Lei de Direitos Autorais
do Japão, portarias governamentais não podem ser objeto de direito autoral — por isso
o desenho oficial das placas (forma, cor, símbolo) é considerado domínio público, e é
seguro usar essas imagens (diferente do miolo do livreto original em si, que é uma
obra comercial protegida). Fontes recomendadas, em ordem de praticidade:

1. **Wikimedia Commons** — `Category:Diagrams of road signs of Japan` e suas
   subcategorias (regulatory/instruction/warning/guide), organizadas por número oficial
   da placa. Arquivos majoritariamente SVG, uniformes, prontos para usar.
2. **MLIT (Ministério da Terra, Infraestrutura, Transporte e Turismo do Japão)** —
   `mlit.go.jp/road/sign/sign/douro/ichiran.pdf`, o quadro oficial com todas as placas
   numeradas; útil para confirmar qual placa corresponde a qual número quando o nome
   do arquivo no Commons for ambíguo.
3. **e-Gov** (`laws.e-gov.go.jp/law/335M50004002003/`) — o texto legal em si, com o
   anexo (別表) que define cada placa; a fonte primária, caso as duas acima não bastem.

**Regra importante**: nunca adicione a uma pergunta `sign` uma imagem cujo arquivo do
Commons não tenha sido conferido de fato (abrindo a página do arquivo e confirmando
que ele representa a placa certa). Um nome de arquivo "parecido" ou um número de placa
assumido por padrão sem checar não é confirmação — o custo de uma imagem errada num
app de estudo para prova é maior do que o de deixar o placeholder temporariamente.

Os arquivos de idioma (`questions.pt.json`, `questions.en.json`) têm sempre o mesmo
número de itens, na mesma ordem, com o mesmo `id`. Campos que variam por idioma:
`capitulo`, `pergunta`, e `alternativas` (para perguntas `sign`). Campos idênticos
em todos os arquivos: `id`, `categoria`, `respostaCorreta` / `respostaCorretaIndex`,
`nivelDificuldade`, `tipo`, `imageUrl`, `paginaReferencia`.

**Invariante crítica de dados**: nunca gere um arquivo de idioma em que um `id` tenha
`respostaCorreta` (geral) ou `respostaCorretaIndex` (sign) diferente dos demais — isso
é um bug crítico que inverte respostas sem aviso.

**Normalização obrigatória na ingestão**: o JSON de origem (`mock_test_regras_transito.json`)
usa `resposta: "Verdadeiro" | "Falso"` e valores acentuados em `nivel_dificuldade`
(`"Fácil"`, `"Médio"`, `"Difícil"`) e `tipo` (`"Padrão"`, `"Pegadinha"`). O script
converte tudo: `respostaCorreta` como boolean e enums **sem acento** (`'Facil'`,
`'Medio'`, `'Dificil'`, `'Padrao'`, `'Pegadinha'`). Os acentos continuam no texto
livre (`pergunta`, `capitulo`) e nos rótulos de UI.

### Cuidado com tradução

São afirmações de regulamento de trânsito: uma palavra trocada pode inverter o
significado (ex.: "é proibido" vs "é permitido"). Ao gerar ou revisar as traduções
para inglês e tagalog:

- Preserve o sentido e o valor lógico verdadeiro/falso da frase original, mesmo que
  isso exija reformular em vez de traduzir literalmente.
- Depois de gerar/alterar traduções em lote, rode uma verificação manual amostral
  (pelo menos ~20 perguntas aleatórias) comparando os três idiomas lado a lado.
- Rótulos de resposta na interface (não confundir com o texto da pergunta):
  - Português: **Verdadeiro / Falso**
  - Inglês: **True / False**
  - Tagalog: **Tama / Mali** (validar se é a formulação mais natural; ajustar se
    necessário)

## Algoritmo central: seleção do Simulado Simples

Vive em `src/lib/selectQuestions.ts`, exportado como função pura, testável sem UI.

Requisitos:

1. Recebe o banco completo de um idioma e devolve exatamente 95 perguntas, sem
   duplicatas.
2. Cobertura por capítulo: todo capítulo com perguntas suficientes deve ter pelo
   menos 1 representante; a cota de cada capítulo é proporcional ao seu tamanho no
   banco completo (método do maior resto, não arredondamento ingênuo).
3. Dentro de cada capítulo, a amostra deve tentar espelhar a proporção de
   `nivelDificuldade` do banco inteiro (calculada dinamicamente a partir dos dados,
   nunca com números fixos no código).
4. Ao final, a proporção agregada de `nivelDificuldade` e de `tipo` na amostra de 95
   deve ficar a no máximo ~5 pontos percentuais da proporção do banco inteiro; se
   não ficar, trocar aleatoriamente itens selecionados por não selecionados do mesmo
   capítulo até corrigir (com limite de tentativas para evitar loop infinito).
5. A ordem final é embaralhada (Fisher–Yates) antes de retornar.
6. Cada chamada usa uma nova fonte de aleatoriedade — duas chamadas seguidas devem,
   na prática, produzir conjuntos diferentes.

Testes obrigatórios para essa função (`tests/lib/selectQuestions.test.ts`):

- Retorna sempre exatamente 95 itens (ou `Math.min(95, banco.length)` se o banco for
  menor, com um `console.warn` nesse caso).
- Nunca retorna `id` duplicado.
- Todo capítulo presente no banco aparece pelo menos uma vez na amostra (quando
  matematicamente possível).
- As proporções de dificuldade e tipo da amostra ficam dentro da tolerância definida.
- Chamadas repetidas produzem ordens/conjuntos diferentes (teste estatístico simples,
  não apenas visual).

O **Simulado Completo** não usa esse algoritmo: apenas embaralha o banco inteiro do
idioma selecionado e o usa por completo.

## Regras de pontuação e aprovação (`src/lib/scoring.ts`)

```ts
type UserAnswer = boolean | number | null;
// boolean → resposta V/F de pergunta geral
// number  → índice da alternativa selecionada em pergunta sign
// null    → sem resposta
```

- Pergunta sem resposta (`null`) conta como errada.
- Acerto de pergunta `geral`: `userAnswer === question.respostaCorreta`
- Acerto de pergunta `sign`: `userAnswer === question.respostaCorretaIndex`
- Aprovação no Simulado Simples: **mínimo de 90 acertos em 95** (≈94,7%).
- No Simulado Completo, aplicar o mesmo corte percentual (~94,7%) como referência
  equivalente, deixando explícito na UI que o corte oficial (90/95) é da prova real
  de 95 perguntas.
- O resultado deve incluir a lista de perguntas erradas com: capítulo, `paginaReferencia`,
  enunciado, resposta dada pelo usuário, resposta correta, dificuldade e tipo.

## Fluxo de telas

1. **Setup**: escolha de idioma + escolha de modo (Simples/Completo) → botão iniciar.
2. **Quiz**: uma pergunta por vez, indicador de progresso, navegação frente/trás,
   botão de finalizar (com aviso se houver perguntas em branco).
   - Perguntas `geral`: botões Verdadeiro/Falso.
   - Perguntas `sign`: imagem da placa acima do enunciado + 3 botões de alternativa.
3. **Results (modal)**: pontuação, selo aprovado/reprovado, lista de erros com
   referência de página, botões "Refazer" (novo sorteio) e "Novo simulado" (volta ao
   Setup).

## Fluxo de trabalho em Git (obrigatório)

Trabalhe como um time faria: nada é commitado direto na `main`. Toda funcionalidade
nasce em uma branch própria, com PR, revisão de checklist e merge só depois dos
testes passarem.

### Convenção de branches

`tipo/descricao-curta`, com `tipo` sendo um de: `chore`, `feat`, `fix`, `refactor`,
`test`, `docs`.

### Convenção de commits

[Conventional Commits](https://www.conventionalcommits.org/):
`feat: adiciona motor de seleção do simulado simples`,
`fix: corrige rótulo de resposta em tagalog`, etc.

### Roteiro de branches sugerido (nesta ordem)

1. `chore/project-scaffold` — Vite + React + TS + Tailwind + ESLint/Prettier + Vitest
   configurados; estrutura de pastas vazia conforme este documento; CI opcional.
2. `feat/data-model-and-seed` — tipos TypeScript do `Question`; os três arquivos
   `questions.*.json` importados/normalizados (campo `respostaCorreta` como boolean);
   script de validação que garante paridade de `id`/`respostaCorreta` entre idiomas.
3. `feat/i18n-foundation` — contexto de idioma, carregamento dos arquivos `ui.*.json`
   e `questions.*.json` conforme idioma escolhido.
4. `feat/question-selection-engine` — `selectQuestions.ts` + `scoring.ts` com os
   testes descritos acima. **Não seguir para a UI antes dos testes desta branch
   passarem.**
5. `feat/setup-screen` — tela de escolha de idioma/modo.
6. `feat/quiz-runner` — tela de pergunta, navegação, progresso, validação de
   perguntas em branco.
7. `feat/results-modal` — modal de resultado, lista de erros, ação de refazer.
8. `chore/responsive-and-a11y` — revisão de responsividade (mobile-first) e
   acessibilidade (labels, foco, contraste, navegação por teclado).
9. `chore/ci` (opcional) — GitHub Actions rodando lint + test em cada PR.
10. Extras opcionais, cada um em sua própria branch, só depois do essencial estar
    completo e mergeado: histórico em `localStorage`, marcar pergunta para revisão,
    filtro por capítulo no Completo, modo escuro.

O sourcing/criação das imagens de placas (ver "Fonte das imagens de placas" acima) não
é uma branch única — é um trabalho contínuo, feito em paralelo, que vai enchendo
`src/assets/signs/` aos poucos via PRs pequenos (ex.: `chore/sign-images-batch-1`).
Nenhuma das branches 5–9 deve esperar esse trabalho terminar para ser mergeada, desde
que o placeholder de imagem ausente (definido em "Imagens de placas") esteja
funcionando.

Cada branch deve resultar em um PR pequeno e revisável, não em uma branch gigante
acumulando várias fases.

## Padrões de código

- Componentes funcionais + hooks; nada de classes.
- Tipagem explícita em props e retornos de função pública; evitar `any`.
- Lógica de negócio fora de componentes (ver `src/lib`); componentes só orquestram.
- Nomes de arquivos de componente em PascalCase; funções utilitárias em camelCase.
- Rodar `npm run lint` e `npm run format` antes de qualquer commit.

## Definição de pronto (Definition of Done)

Uma branch só está pronta para PR quando:

- [ ] `npm run lint` sem erros
- [ ] `npm run test` sem falhas
- [ ] Funcionalidade testada manualmente em viewport de celular e desktop
- [ ] Nenhuma lógica de seleção/pontuação duplicada em componente de UI
- [ ] Textos novos existem nos três arquivos de idioma (nunca só em português)
- [ ] `CLAUDE.md` atualizado, se a branch mudar arquitetura, algoritmo ou convenção

## O que evitar

- Não reintroduzir um backend "só para simplificar" — o requisito é rodar 100%
  estático.
- Não hardcodar o tamanho do banco de perguntas (nem 95, nem qualquer contagem total
  atual) como número mágico sem constante nomeada, derivada de `questions.length` —
  o banco de perguntas cresce com o tempo (já passou de 388 para 583 uma vez só
  durante a fase de conteúdo, antes mesmo do app existir).
- Não misturar texto de UI e texto de pergunta no mesmo arquivo de tradução.
- Não fazer merge de uma branch com testes quebrados, mesmo que "seja só temporário".
