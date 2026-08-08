# Data Model and Seed Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Define the TypeScript `Question` type, produce three normalized JSON question banks (PT/EN/TL), and add a Vitest test that validates id and `respostaCorreta` parity across all three files.

**Architecture:** Source data (`mock_test_regras_transito.json`, 583 questions in Portuguese) is normalized into `questions.pt.json` by renaming fields and stripping accents from enum values. `questions.en.json` and `questions.tl.json` share identical non-text fields; only `capitulo` and `pergunta` are translated. A Vitest test in `tests/lib/validateData.test.ts` enforces cross-language structural integrity.

**Tech Stack:** TypeScript 5 (type definitions), JSON (data), Vitest 2 (validation test).

---

## Field Mapping: Source → Target

| Source field | Target field | Transform |
|---|---|---|
| `id` | `id` | unchanged |
| `capitulo` | `capitulo` | PT unchanged; EN/TL translated |
| `pagina_referencia` | `paginaReferencia` | renamed, unchanged value |
| `pergunta` | `pergunta` | PT unchanged; EN/TL translated |
| `resposta: "Verdadeiro"` | `respostaCorreta: true` | string → boolean |
| `resposta: "Falso"` | `respostaCorreta: false` | string → boolean |
| `nivel_dificuldade: "Fácil"` | `nivelDificuldade: "Facil"` | renamed + accent stripped |
| `nivel_dificuldade: "Médio"` | `nivelDificuldade: "Medio"` | renamed + accent stripped |
| `nivel_dificuldade: "Difícil"` | `nivelDificuldade: "Dificil"` | renamed + accent stripped |
| `tipo: "Padrão"` | `tipo: "Padrao"` | accent stripped |
| `tipo: "Pegadinha"` | `tipo: "Pegadinha"` | unchanged |
| `categoria` | `categoria` | unchanged (`"geral"` or `"sign"`) |

## Chapter Name Translations

All 10 unique `capitulo` values and their EN/TL equivalents (used in Tasks 5 and 6):

| Portuguese | English | Tagalog |
|---|---|---|
| Capítulo 1 - Conhecimentos comuns a pedestres e motoristas | Chapter 1 - Knowledge common to pedestrians and drivers | Kabanata 1 - Kaalaman na karaniwan sa mga pedestrian at nagmamaneho |
| Capítulo 2 - Antes de dirigir o automóvel | Chapter 2 - Before driving a vehicle | Kabanata 2 - Bago magmaneho ng sasakyan |
| Capítulo 3 - Forma de dirigir o automóvel | Chapter 3 - How to drive a vehicle | Kabanata 3 - Paraan ng pagmamaneho ng sasakyan |
| Capítulo 4 - Quando dirigir em locais perigosos | Chapter 4 - Driving in dangerous locations | Kabanata 4 - Pagmamaneho sa mga mapanganib na lugar |
| Capítulo 5 - Trânsito em auto-estradas | Chapter 5 - Driving on expressways | Kabanata 5 - Pagmamaneho sa mga expressway |
| Capítulo 6 - Método de dirigir motos | Chapter 6 - How to ride a motorcycle | Kabanata 6 - Paraan ng pagmamaneho ng motorsiklo |
| Capítulo 7 - Motorista de veículo de passageiro / motorista substituto | Chapter 7 - Passenger vehicle driver / substitute driver | Kabanata 7 - Nagmamaneho ng sasakyan para sa pasahero / kapalit na nagmamaneho |
| Capítulo 8 - Acidentes, problemas mecânicos e desastres | Chapter 8 - Accidents, mechanical problems and disasters | Kabanata 8 - Mga aksidente, pagkasira ng sasakyan at kalamidad |
| Capítulo 9 - Obrigações do proprietário/usuário do veículo | Chapter 9 - Obligations of the vehicle owner/user | Kabanata 9 - Mga obligasyon ng may-ari/gumagamit ng sasakyan |
| Folha Anexa - Sinalização vertical, horizontal, sinais e tipos de veículos | Annex Sheet - Vertical signs, horizontal markings, signals and vehicle types | Kalakip na Pahina - Mga patayong karatula, pahalang na marka, senyales at uri ng sasakyan |

## Files

- Create: `src/types/question.ts`
- Modify: `tsconfig.app.json` (add `resolveJsonModule: true`)
- Create: `tests/lib/validateData.test.ts`
- Create: `src/data/questions.pt.json` (583 entries)
- Create: `src/data/questions.en.json` (583 entries)
- Create: `src/data/questions.tl.json` (583 entries)

---

### Task 1: Create branch

- [ ] **Step 1: Create feature branch from main**

```bash
git checkout main
git checkout -b feat/data-model-and-seed
```

Expected: now on branch `feat/data-model-and-seed`.

---

### Task 2: Question TypeScript type + tsconfig patch

**Files:**
- Create: `src/types/question.ts`
- Modify: `tsconfig.app.json`

- [ ] **Step 1: Write the Question interface**

Create `src/types/question.ts`:

```typescript
export type DifficultyLevel = 'Facil' | 'Medio' | 'Dificil';
export type QuestionType = 'Padrao' | 'Pegadinha';
export type QuestionCategory = 'geral' | 'sign';

export interface Question {
  id: number;
  capitulo: string;
  paginaReferencia: string;
  pergunta: string;
  respostaCorreta: boolean;
  nivelDificuldade: DifficultyLevel;
  tipo: QuestionType;
  categoria: QuestionCategory;
}
```

- [ ] **Step 2: Enable JSON imports in tsconfig.app.json**

Open `tsconfig.app.json` and add `"resolveJsonModule": true` inside `compilerOptions`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "resolveJsonModule": true,
    "types": ["vitest/globals"]
  },
  "include": ["src", "tests"]
}
```

- [ ] **Step 3: Commit**

```bash
git add src/types/question.ts tsconfig.app.json
git commit -m "feat: add Question TypeScript type and enable resolveJsonModule"
```

---

### Task 3: Validation test (write before data — TDD)

**Files:**
- Create: `tests/lib/validateData.test.ts`

- [ ] **Step 1: Write the validation test**

Create `tests/lib/validateData.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import ptQuestions from '../../src/data/questions.pt.json';
import enQuestions from '../../src/data/questions.en.json';
import tlQuestions from '../../src/data/questions.tl.json';
import type { Question } from '../../src/types/question';

const pt = ptQuestions as Question[];
const en = enQuestions as Question[];
const tl = tlQuestions as Question[];

describe('question bank parity', () => {
  it('all three files have the same number of questions', () => {
    expect(en.length).toBe(pt.length);
    expect(tl.length).toBe(pt.length);
  });

  it('ids are identical across all three files in the same order', () => {
    pt.forEach((q, i) => {
      expect(en[i].id).toBe(q.id);
      expect(tl[i].id).toBe(q.id);
    });
  });

  it('respostaCorreta is identical across all three files', () => {
    pt.forEach((q, i) => {
      expect(en[i].respostaCorreta).toBe(q.respostaCorreta);
      expect(tl[i].respostaCorreta).toBe(q.respostaCorreta);
    });
  });

  it('nivelDificuldade is identical across all three files', () => {
    pt.forEach((q, i) => {
      expect(en[i].nivelDificuldade).toBe(q.nivelDificuldade);
      expect(tl[i].nivelDificuldade).toBe(q.nivelDificuldade);
    });
  });

  it('tipo is identical across all three files', () => {
    pt.forEach((q, i) => {
      expect(en[i].tipo).toBe(q.tipo);
      expect(tl[i].tipo).toBe(q.tipo);
    });
  });

  it('categoria is identical across all three files', () => {
    pt.forEach((q, i) => {
      expect(en[i].categoria).toBe(q.categoria);
      expect(tl[i].categoria).toBe(q.categoria);
    });
  });

  it('paginaReferencia is identical across all three files', () => {
    pt.forEach((q, i) => {
      expect(en[i].paginaReferencia).toBe(q.paginaReferencia);
      expect(tl[i].paginaReferencia).toBe(q.paginaReferencia);
    });
  });

  it('respostaCorreta values are boolean', () => {
    pt.forEach((q) => {
      expect(typeof q.respostaCorreta).toBe('boolean');
    });
  });

  it('nivelDificuldade values use unaccented enum strings', () => {
    const valid = new Set(['Facil', 'Medio', 'Dificil']);
    pt.forEach((q) => {
      expect(valid.has(q.nivelDificuldade)).toBe(true);
    });
  });

  it('tipo values use unaccented enum strings', () => {
    const valid = new Set(['Padrao', 'Pegadinha']);
    pt.forEach((q) => {
      expect(valid.has(q.tipo)).toBe(true);
    });
  });
});
```

- [ ] **Step 2: Run test — expect failure (data files don't exist yet)**

```bash
npm run test
```

Expected: FAIL with "Failed to resolve import" or similar module-not-found error for the three JSON files. This confirms the test is wired correctly.

---

### Task 4: Create questions.pt.json

**Files:**
- Create: `src/data/questions.pt.json`

- [ ] **Step 1: Generate questions.pt.json via Node script**

Run this one-off Node command to normalize the source data into the target format:

```bash
node -e "
const src = JSON.parse(require('fs').readFileSync('mock_test_regras_transito.json','utf8'));
const nivelMap = { 'Fácil': 'Facil', 'Médio': 'Medio', 'Difícil': 'Dificil' };
const tipoMap  = { 'Padrão': 'Padrao', 'Pegadinha': 'Pegadinha' };
const out = src.perguntas.map(q => ({
  id: q.id,
  capitulo: q.capitulo,
  paginaReferencia: q.pagina_referencia,
  pergunta: q.pergunta,
  respostaCorreta: q.resposta === 'Verdadeiro',
  nivelDificuldade: nivelMap[q.nivel_dificuldade],
  tipo: tipoMap[q.tipo],
  categoria: q.categoria
}));
require('fs').writeFileSync('src/data/questions.pt.json', JSON.stringify(out, null, 2));
console.log('Written', out.length, 'questions');
"
```

Expected output: `Written 583 questions`. File `src/data/questions.pt.json` now exists.

- [ ] **Step 2: Spot-check the file**

```bash
node -e "
const q = JSON.parse(require('fs').readFileSync('src/data/questions.pt.json','utf8'));
console.log('count:', q.length);
console.log('first:', JSON.stringify(q[0], null, 2));
console.log('last:', JSON.stringify(q[q.length-1], null, 2));
const bools = q.every(x => typeof x.respostaCorreta === 'boolean');
const niveis = [...new Set(q.map(x=>x.nivelDificuldade))].sort();
const tipos = [...new Set(q.map(x=>x.tipo))].sort();
console.log('respostaCorreta all boolean:', bools);
console.log('nivelDificuldade values:', niveis);
console.log('tipo values:', tipos);
"
```

Expected:
```
count: 583
respostaCorreta all boolean: true
nivelDificuldade values: [ 'Dificil', 'Facil', 'Medio' ]
tipo values: [ 'Padrao', 'Pegadinha' ]
```

- [ ] **Step 3: Commit**

```bash
git add src/data/questions.pt.json
git commit -m "feat: add normalized questions.pt.json (583 questions)"
```

---

### Task 5: Create questions.en.json

**Files:**
- Create: `src/data/questions.en.json`

**Translation rules:**
- `capitulo`: translate using the chapter mapping table at the top of this plan (10 fixed values)
- `pergunta`: translate each question from Portuguese to English, preserving the true/false logical value of the statement and exact technical meaning. Legal/regulatory wording must be precise.
- All other fields: copy verbatim from `questions.pt.json`

- [ ] **Step 1: Generate questions.en.json**

Write `src/data/questions.en.json` — an array of 583 objects following this exact structure:

```json
[
  {
    "id": 1,
    "capitulo": "Chapter 1 - Knowledge common to pedestrians and drivers",
    "paginaReferencia": "4",
    "pergunta": "The Traffic Rules booklet was created to guide pedestrians and drivers in building a comfortable and safe automobile society.",
    "respostaCorreta": true,
    "nivelDificuldade": "Medio",
    "tipo": "Padrao",
    "categoria": "geral"
  },
  {
    "id": 2,
    "capitulo": "Chapter 1 - Knowledge common to pedestrians and drivers",
    "paginaReferencia": "4",
    "pergunta": "According to the booklet, only drivers need to know the Traffic Rules well; pedestrians do not need to worry about it.",
    "respostaCorreta": false,
    "nivelDificuldade": "Medio",
    "tipo": "Pegadinha",
    "categoria": "geral"
  }
]
```

All 583 entries must be present. `capitulo` must use exactly the English chapter names from the mapping table above.

- [ ] **Step 2: Spot-check 5 random entries**

Run the following and verify the English text makes logical sense and matches the Portuguese:

```bash
node -e "
const pt = JSON.parse(require('fs').readFileSync('src/data/questions.pt.json','utf8'));
const en = JSON.parse(require('fs').readFileSync('src/data/questions.en.json','utf8'));
[0, 100, 200, 300, 400].forEach(i => {
  console.log('--- id', pt[i].id);
  console.log('PT:', pt[i].pergunta);
  console.log('EN:', en[i].pergunta);
  console.log('match respostaCorreta:', pt[i].respostaCorreta === en[i].respostaCorreta);
});
"
```

Expected: each EN line is a semantically accurate English rendering of the PT line, with matching `respostaCorreta` values.

- [ ] **Step 3: Commit**

```bash
git add src/data/questions.en.json
git commit -m "feat: add questions.en.json with English translations (583 questions)"
```

---

### Task 6: Create questions.tl.json

**Files:**
- Create: `src/data/questions.tl.json`

**Translation rules:**
- `capitulo`: translate using the Tagalog chapter mapping table at the top of this plan (10 fixed values)
- `pergunta`: translate each question from Portuguese to Tagalog, preserving true/false logical value and regulatory meaning
- True/False answer labels in the UI (not in this file): **Tama** (True) / **Mali** (False) — do not confuse with the `respostaCorreta` boolean field, which is unchanged
- All other fields: copy verbatim from `questions.pt.json`

- [ ] **Step 1: Generate questions.tl.json**

Write `src/data/questions.tl.json` — an array of 583 objects with the same structure as `questions.en.json` but with Tagalog `capitulo` and `pergunta`:

```json
[
  {
    "id": 1,
    "capitulo": "Kabanata 1 - Kaalaman na karaniwan sa mga pedestrian at nagmamaneho",
    "paginaReferencia": "4",
    "pergunta": "Ang aklat ng Mga Patakaran sa Trapiko ay ginawa upang gabayan ang mga pedestrian at nagmamaneho sa pagbuo ng isang komportable at ligtas na lipunang may sasakyan.",
    "respostaCorreta": true,
    "nivelDificuldade": "Medio",
    "tipo": "Padrao",
    "categoria": "geral"
  },
  {
    "id": 2,
    "capitulo": "Kabanata 1 - Kaalaman na karaniwan sa mga pedestrian at nagmamaneho",
    "paginaReferencia": "4",
    "pergunta": "Ayon sa aklat, ang mga nagmamaneho lamang ang kailangang malaman nang mabuti ang Mga Patakaran sa Trapiko; hindi na kailangang alalahanin ng mga pedestrian ito.",
    "respostaCorreta": false,
    "nivelDificuldade": "Medio",
    "tipo": "Pegadinha",
    "categoria": "geral"
  }
]
```

All 583 entries must be present. `capitulo` must use exactly the Tagalog chapter names from the mapping table above.

- [ ] **Step 2: Spot-check 5 random entries**

```bash
node -e "
const pt = JSON.parse(require('fs').readFileSync('src/data/questions.pt.json','utf8'));
const tl = JSON.parse(require('fs').readFileSync('src/data/questions.tl.json','utf8'));
[0, 100, 200, 300, 400].forEach(i => {
  console.log('--- id', pt[i].id);
  console.log('PT:', pt[i].pergunta);
  console.log('TL:', tl[i].pergunta);
  console.log('match respostaCorreta:', pt[i].respostaCorreta === tl[i].respostaCorreta);
});
"
```

- [ ] **Step 3: Commit**

```bash
git add src/data/questions.tl.json
git commit -m "feat: add questions.tl.json with Tagalog translations (583 questions)"
```

---

### Task 7: Run all validation tests

- [ ] **Step 1: Run the full test suite**

```bash
npm run test
```

Expected: **10 tests pass**, 0 failures. The test file is `tests/lib/validateData.test.ts`.

- [ ] **Step 2: Run lint**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 3: Run build**

```bash
npm run build
```

Expected: build succeeds. This confirms TypeScript accepts the JSON imports via `resolveJsonModule`.

- [ ] **Step 4: Commit validation test**

```bash
git add tests/lib/validateData.test.ts
git commit -m "test: add cross-language question bank parity validation"
```

---

### Task 8: Final commit + branch ready

- [ ] **Step 1: Verify git log**

```bash
git log --oneline
```

Expected (newest first):
```
<hash> test: add cross-language question bank parity validation
<hash> feat: add questions.tl.json with Tagalog translations (583 questions)
<hash> feat: add questions.en.json with English translations (583 questions)
<hash> feat: add normalized questions.pt.json (583 questions)
<hash> feat: add Question TypeScript type and enable resolveJsonModule
<hash> chore: initial commit with CLAUDE.md and source data  (from main)
```

- [ ] **Step 2: Confirm branch is feat/data-model-and-seed**

```bash
git branch
```

Expected: `* feat/data-model-and-seed` is the active branch.

Branch is ready for PR/merge review.
