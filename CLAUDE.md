# CLAUDE.md

Este arquivo é o guia de contexto persistente do projeto. Leia-o antes de qualquer
tarefa neste repositório e mantenha-o atualizado sempre que uma decisão de arquitetura
mudar.

## Visão geral do projeto

Aplicação web de simulado (mock test) para a prova de regras de trânsito do Japão,
no formato Verdadeiro/Falso. Roda inteiramente no front-end (sem backend), com dois
modos de simulado e suporte a três idiomas.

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
npm run dev        # ambiente de desenvolvimento
npm run build       # build de produção
npm run preview     # servir o build localmente
npm run lint         # eslint
npm run format       # prettier --write
npm run test          # vitest
npm run test:watch    # vitest em watch mode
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

Cada pergunta, em qualquer um dos três arquivos de idioma, segue este formato:

```ts
interface Question {
  id: number;
  capitulo: string;              // nome do capítulo, já traduzido no idioma do arquivo
  paginaReferencia: string;      // página do livreto original — não é texto livre, não traduzir
  pergunta: string;               // enunciado, já traduzido no idioma do arquivo
  respostaCorreta: boolean;       // true = afirmação verdadeira. Idêntico nos 3 arquivos.
  nivelDificuldade: 'Facil' | 'Medio' | 'Dificil'; // idêntico nos 3 arquivos
  tipo: 'Padrao' | 'Pegadinha';                     // idêntico nos 3 arquivos
  categoria: 'sign' | 'geral';                      // idêntico nos 3 arquivos, não traduzir
}
```

`categoria: 'sign'` marca perguntas que se referem a uma placa ou marcação
específica do anexo de sinalização (ex.: "a placa X significa Y"). Essas perguntas
devem ter uma imagem correspondente exibida na UI (ver seção "Imagens de placas"
abaixo). Todas as demais perguntas usam `categoria: 'geral'` e não têm imagem
associada. Hoje, 210 das ~583 perguntas do banco são `sign`; esse número cresce se
mais perguntas de sinalização forem adicionadas — não hardcode a contagem em lugar
nenhum do código.

## Imagens de placas (perguntas `categoria: 'sign'`)

Cada pergunta com `categoria: 'sign'` precisa de uma imagem ilustrando a placa ou
marcação a que ela se refere, exibida acima do enunciado na tela do quiz.

- Cada placa pode ser resolvida de **duas formas**, à escolha de quem estiver
  adicionando a imagem — não é preciso escolher uma abordagem única para o projeto
  inteiro:
  1. **Arquivo local**: salvar o SVG (ou PNG) em `src/assets/signs/{id}.svg` e deixar
     o componente importá-lo automaticamente a partir do `id`.
  2. **Link direto para o Wikimedia Commons**: usar a URL da imagem diretamente como
     `src` de um `<img>`, sem baixar nada.
- O mapeamento de cada pergunta para sua imagem (local ou remota) vive num único
  arquivo, `src/assets/signs/index.ts`, como `Record<number, string>`: se o valor
  começar com `http`, o componente trata como URL remota; caso contrário, trata como
  caminho de arquivo local dentro de `src/assets/signs/`. Isso permite misturar as
  duas abordagens livremente enquanto as imagens vão sendo adicionadas aos poucos.
- **Atenção ao usar link direto do Commons**: a URL da página do arquivo (o formato
  `https://commons.wikimedia.org/wiki/File:Nome_do_arquivo.svg` — que é o formato
  usado na planilha de checklist e nas confirmações feitas até agora) é uma página
  HTML, não a imagem em si, e não funciona dentro de um `<img src>`. Para link direto
  utilizável, use o redirecionamento estável do Commons trocando `/wiki/File:` por
  `/wiki/Special:FilePath/`, por exemplo:
  `https://commons.wikimedia.org/wiki/Special:FilePath/Japan_road_sign_303.svg`.
  Esse redirecionamento sempre aponta para a versão atual do arquivo, mesmo que ele
  seja re-enviado no futuro.
- Trade-off a documentar no PR de cada imagem adicionada por link direto: isso
  introduz uma dependência de rede específica para aquela pergunta (o app deixa de
  funcionar 100% offline para ela); arquivo local não tem esse problema, mas dá mais
  trabalho no momento de adicionar. Se o app precisar funcionar totalmente offline no
  futuro, isso é motivo para migrar as URLs remotas para arquivos locais — registre
  esse débito técnico quando ele existir, não deixe implícito.
- Se um link direto do Commons falhar ao carregar (arquivo renomeado, indisponível
  etc.), o componente deve cair no mesmo placeholder neutro usado para perguntas sem
  imagem (`onError` da tag `<img>`), nunca quebrar a tela.
- Como as imagens são as mesmas independentemente do idioma exibido, elas **não**
  entram nos arquivos `questions.pt/en/tl.json` — ficam fora do conteúdo traduzido,
  associadas só pelo `id`.
- Nem toda pergunta `sign` corresponde a uma placa 100% oficial/exata do livreto
  (algumas descrevem a categoria/formato de um grupo de placas, não uma placa única);
  ao produzir a imagem, priorize clareza da forma/cor/símbolo descrito no enunciado
  em vez de tentar reproduzir com exatidão fotográfica a arte original do livreto.
- Se uma pergunta `sign` ainda não tiver imagem pronta, o componente deve exibir um
  placeholder neutro (ex.: ícone genérico de "sinalização") em vez de quebrar — nunca
  deixe a ausência de uma imagem impedir o carregamento do quiz. **Trate isso como o
  estado normal no início do projeto, não como uma exceção rara**: na prática, a
  maioria das perguntas `sign` provavelmente vai começar sem imagem e ser preenchida
  aos poucos. Nenhuma branch de UI deve ficar bloqueada esperando o conjunto completo
  de imagens.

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

Existe uma planilha de trabalho (`checklist_placas_para_imagens.csv`) mapeando cada
pergunta `sign` a uma sugestão de busca e, quando já confirmado, o arquivo exato do
Commons. Ela deve ser versionada em `docs/checklist-placas-para-imagens.csv` — trate-a
como o índice de progresso do sourcing de imagens, não como algo descartável. Ao
adicionar uma imagem em `src/assets/signs/`, atualize a linha correspondente nessa
planilha.

**Regra importante**: nunca adicione a uma pergunta `sign` uma imagem cujo arquivo do
Commons não tenha sido conferido de fato (abrindo a página do arquivo e confirmando
que ele representa a placa certa). Um nome de arquivo "parecido" ou um número de placa
assumido por padrão sem checar não é confirmação — o custo de uma imagem errada num
app de estudo para prova é maior do que o de deixar o placeholder temporariamente.

Os três arquivos (`questions.pt.json`, `questions.en.json`, `questions.tl.json`) têm
sempre o mesmo número de itens, na mesma ordem, com o mesmo `id`. Apenas `capitulo` e
`pergunta` mudam de texto entre eles. **Nunca gere um arquivo de idioma em que um `id`
tenha `respostaCorreta` diferente dos outros dois — isso é um bug crítico de dados.**

**Normalização obrigatória na ingestão**: o JSON de origem (`mock_test_regras_transito.json`)
usa `resposta: "Verdadeiro" | "Falso"` e valores acentuados em `nivel_dificuldade`
(`"Fácil"`, `"Médio"`, `"Difícil"`) e `tipo` (`"Padrão"`, `"Pegadinha"`). Na branch
`feat/data-model-and-seed`, converta tudo para o formato acima: `respostaCorreta`
como boolean e os enums **sem acento** (`'Facil' | 'Medio' | 'Dificil'`,
`'Padrao' | 'Pegadinha'`) — isso evita problemas de encoding/comparação de string no
código. Os acentos continuam existindo normalmente no texto livre (`pergunta`,
`capitulo`) e em qualquer rótulo exibido na UI; a remoção é só para os valores de enum
internos.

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

- Pergunta sem resposta conta como errada.
- Aprovação no Simulado Simples: **mínimo de 90 acertos em 95** (≈94,7%).
- No Simulado Completo, aplicar o mesmo corte percentual (~94,7%) como referência
  equivalente, deixando explícito na UI que o corte oficial (90/95) é da prova real
  de 95 perguntas.
- O resultado deve incluir a lista de perguntas erradas com: capítulo, `paginaReferencia`,
  enunciado, resposta dada pelo usuário, resposta correta, dificuldade e tipo.

## Fluxo de telas

1. **Setup**: escolha de idioma + escolha de modo (Simples/Completo) → botão iniciar.
2. **Quiz**: uma pergunta por vez, indicador de progresso, navegação para
   frente/trás, botões Verdadeiro/Falso traduzidos, botão de finalizar (com aviso se
   houver perguntas em branco).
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
