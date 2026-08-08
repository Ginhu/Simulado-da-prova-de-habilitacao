# Question Selection Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement `selectQuestions` (Largest Remainder Method + difficulty balancing + Fisher-Yates shuffle) and `calculateResult` (scoring and pass/fail logic) as pure, tested functions in `src/lib/`.

**Architecture:** Both files are pure TypeScript with zero React dependencies — they can be imported by components, tested in isolation, and run in any environment. `scoring.ts` owns the quiz-rule constants (`QUIZ_SIZE = 95`, `PASS_THRESHOLD = 90`). `selectQuestions.ts` imports `QUIZ_SIZE` from `scoring.ts`. No magic numbers anywhere else in the codebase.

**Tech Stack:** TypeScript 5, Vitest 2 (tests written first — TDD).

---

## Bank stats (for test assertions)

The live bank (`questions.pt.json`) has 583 questions across 10 chapters:

| Chapter | Size | LRM quota |
|---|---|---|
| Capítulo 1 | 44 | 7 |
| Capítulo 2 | 61 | 10 |
| Capítulo 3 | 106 | 17 |
| Capítulo 4 | 39 | 6 |
| Capítulo 5 | 20 | 3 |
| Capítulo 6 | 27 | 5 |
| Capítulo 7 | 17 | 3 |
| Capítulo 8 | 26 | 4 |
| Capítulo 9 | 18 | 3 |
| Folha Anexa | 225 | 37 |

Difficulty: Facil 7.55%, Medio 81.82%, Dificil 10.63%
Type: Padrao 90.57%, Pegadinha 9.43%

---

## Files

- Create: `src/lib/scoring.ts`
- Create: `src/lib/selectQuestions.ts`
- Create: `tests/lib/scoring.test.ts`
- Create: `tests/lib/selectQuestions.test.ts`

---

### Task 1: Create branch

- [ ] **Step 1: Create feature branch**

```bash
git checkout main
git checkout -b feat/question-selection-engine
```

---

### Task 2: scoring.ts — tests first (TDD)

**Files:**
- Create: `tests/lib/scoring.test.ts` (write first)
- Create: `src/lib/scoring.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/lib/scoring.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import type { Question } from '../../src/types/question';
import {
  QUIZ_SIZE,
  PASS_THRESHOLD,
  PASS_RATIO,
  calculateResult,
} from '../../src/lib/scoring';

function makeQuestion(id: number, correct: boolean): Question {
  return {
    id,
    capitulo: 'Cap 1',
    paginaReferencia: '1',
    pergunta: `Pergunta ${id}`,
    respostaCorreta: correct,
    nivelDificuldade: 'Medio',
    tipo: 'Padrao',
    categoria: 'geral',
  };
}

function makeBank(size: number, allCorrect: boolean): Question[] {
  return Array.from({ length: size }, (_, i) => makeQuestion(i + 1, allCorrect));
}

describe('constants', () => {
  it('QUIZ_SIZE is 95', () => {
    expect(QUIZ_SIZE).toBe(95);
  });

  it('PASS_THRESHOLD is 90', () => {
    expect(PASS_THRESHOLD).toBe(90);
  });

  it('PASS_RATIO is 90/95', () => {
    expect(PASS_RATIO).toBeCloseTo(90 / 95);
  });
});

describe('calculateResult — simple mode', () => {
  it('unanswered question counts as wrong', () => {
    const questions = [makeQuestion(1, true)];
    const answers = new Map<number, boolean | null>();
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(0);
    expect(result.wrongQuestions).toHaveLength(1);
    expect(result.wrongQuestions[0].userAnswer).toBeNull();
  });

  it('correct answer increments score', () => {
    const questions = [makeQuestion(1, true)];
    const answers = new Map([[1, true]]);
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(1);
    expect(result.wrongQuestions).toHaveLength(0);
  });

  it('wrong answer is listed in wrongQuestions with user answer', () => {
    const questions = [makeQuestion(1, true)];
    const answers = new Map<number, boolean | null>([[1, false]]);
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(0);
    expect(result.wrongQuestions[0].userAnswer).toBe(false);
    expect(result.wrongQuestions[0].question.id).toBe(1);
  });

  it('passes with exactly 90 correct out of 95', () => {
    const questions = makeBank(QUIZ_SIZE, true);
    const answers = new Map<number, boolean | null>(
      questions.map((q, i) => [q.id, i < PASS_THRESHOLD ? true : null]),
    );
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(PASS_THRESHOLD);
    expect(result.passed).toBe(true);
  });

  it('fails with 89 correct out of 95', () => {
    const questions = makeBank(QUIZ_SIZE, true);
    const answers = new Map<number, boolean | null>(
      questions.map((q, i) => [q.id, i < PASS_THRESHOLD - 1 ? true : null]),
    );
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(PASS_THRESHOLD - 1);
    expect(result.passed).toBe(false);
  });

  it('result includes total, score, mode', () => {
    const questions = makeBank(QUIZ_SIZE, true);
    const answers = new Map(questions.map((q) => [q.id, true]));
    const result = calculateResult(questions, answers, 'simples');
    expect(result.total).toBe(QUIZ_SIZE);
    expect(result.score).toBe(QUIZ_SIZE);
    expect(result.mode).toBe('simples');
  });
});

describe('calculateResult — completo mode', () => {
  it('uses proportional threshold rounded up', () => {
    // 200 questions: ceil(200 * 90/95) = ceil(189.47) = 190
    const questions = makeBank(200, true);
    const threshold = Math.ceil(PASS_RATIO * 200);
    const answersPass = new Map<number, boolean | null>(
      questions.map((q, i) => [q.id, i < threshold ? true : null]),
    );
    const answersFail = new Map<number, boolean | null>(
      questions.map((q, i) => [q.id, i < threshold - 1 ? true : null]),
    );
    expect(calculateResult(questions, answersPass, 'completo').passed).toBe(true);
    expect(calculateResult(questions, answersFail, 'completo').passed).toBe(false);
  });

  it('wrong questions include full question object', () => {
    const q = makeQuestion(42, false);
    const answers = new Map<number, boolean | null>([[42, true]]);
    const result = calculateResult([q], answers, 'completo');
    expect(result.wrongQuestions[0].question.id).toBe(42);
    expect(result.wrongQuestions[0].question.capitulo).toBe('Cap 1');
    expect(result.wrongQuestions[0].question.paginaReferencia).toBe('1');
  });
});
```

- [ ] **Step 2: Run — expect failure**

```bash
npm run test -- tests/lib/scoring.test.ts
```

Expected: FAIL — `scoring.ts` does not exist.

- [ ] **Step 3: Implement `src/lib/scoring.ts`**

```typescript
import type { Question } from '../types/question';

export const QUIZ_SIZE = 95;
export const PASS_THRESHOLD = 90;
export const PASS_RATIO = PASS_THRESHOLD / QUIZ_SIZE;

export type QuizMode = 'simples' | 'completo';

export interface WrongQuestion {
  question: Question;
  userAnswer: boolean | null;
}

export interface QuizResult {
  score: number;
  total: number;
  passed: boolean;
  wrongQuestions: WrongQuestion[];
  mode: QuizMode;
}

export function calculateResult(
  questions: Question[],
  answers: Map<number, boolean | null>,
  mode: QuizMode,
): QuizResult {
  const wrongQuestions: WrongQuestion[] = [];
  let score = 0;

  for (const question of questions) {
    const userAnswer = answers.get(question.id) ?? null;
    if (userAnswer === question.respostaCorreta) {
      score++;
    } else {
      wrongQuestions.push({ question, userAnswer });
    }
  }

  const total = questions.length;
  const minPass =
    mode === 'simples' ? PASS_THRESHOLD : Math.ceil(PASS_RATIO * total);

  return { score, total, passed: score >= minPass, wrongQuestions, mode };
}
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm run test -- tests/lib/scoring.test.ts
```

Expected: **9 tests pass**.

- [ ] **Step 5: Commit**

```bash
git add src/lib/scoring.ts tests/lib/scoring.test.ts
git commit -m "feat: add scoring.ts with calculateResult and quiz constants"
```

---

### Task 3: selectQuestions.ts — tests first (TDD)

**Files:**
- Create: `tests/lib/selectQuestions.test.ts` (write first)
- Create: `src/lib/selectQuestions.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/lib/selectQuestions.test.ts`:

```typescript
import { describe, it, expect, vi } from 'vitest';
import { getQuestions } from '../../src/lib/i18n';
import { selectQuestions } from '../../src/lib/selectQuestions';
import { QUIZ_SIZE } from '../../src/lib/scoring';

const BANK = getQuestions('pt');

describe('selectQuestions', () => {
  it('returns exactly 95 questions from a full bank', () => {
    expect(selectQuestions(BANK)).toHaveLength(QUIZ_SIZE);
  });

  it('never returns duplicate ids', () => {
    const result = selectQuestions(BANK);
    const ids = result.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every chapter in the bank is represented at least once', () => {
    const result = selectQuestions(BANK);
    const bankChapters = new Set(BANK.map((q) => q.capitulo));
    const sampleChapters = new Set(result.map((q) => q.capitulo));
    bankChapters.forEach((c) => {
      expect(sampleChapters.has(c)).toBe(true);
    });
  });

  it('difficulty proportions are within 5pp of the bank', () => {
    const result = selectQuestions(BANK);
    const n = result.length;
    const bankN = BANK.length;

    (['Facil', 'Medio', 'Dificil'] as const).forEach((level) => {
      const bankRatio = BANK.filter((q) => q.nivelDificuldade === level).length / bankN;
      const sampleRatio = result.filter((q) => q.nivelDificuldade === level).length / n;
      expect(Math.abs(sampleRatio - bankRatio)).toBeLessThanOrEqual(0.05);
    });
  });

  it('tipo proportions are within 5pp of the bank', () => {
    const result = selectQuestions(BANK);
    const n = result.length;
    const bankN = BANK.length;

    (['Padrao', 'Pegadinha'] as const).forEach((tipo) => {
      const bankRatio = BANK.filter((q) => q.tipo === tipo).length / bankN;
      const sampleRatio = result.filter((q) => q.tipo === tipo).length / n;
      expect(Math.abs(sampleRatio - bankRatio)).toBeLessThanOrEqual(0.05);
    });
  });

  it('repeated calls produce different orderings', () => {
    const result1 = selectQuestions(BANK);
    const result2 = selectQuestions(BANK);
    const sameOrder = result1.every((q, i) => q.id === result2[i].id);
    expect(sameOrder).toBe(false);
  });

  it('returns min(95, bank.length) and warns when bank is smaller', () => {
    const smallBank = BANK.slice(0, 50);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = selectQuestions(smallBank);
    expect(result).toHaveLength(50);
    expect(warnSpy).toHaveBeenCalledOnce();
    warnSpy.mockRestore();
  });
});
```

- [ ] **Step 2: Run — expect failure**

```bash
npm run test -- tests/lib/selectQuestions.test.ts
```

Expected: FAIL — `selectQuestions` does not exist.

- [ ] **Step 3: Implement `src/lib/selectQuestions.ts`**

```typescript
import type { Question } from '../types/question';
import { QUIZ_SIZE } from './scoring';

function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function groupBy<T>(arr: T[], key: keyof T): Record<string, T[]> {
  const map: Record<string, T[]> = {};
  arr.forEach((item) => {
    const k = String(item[key]);
    if (!map[k]) map[k] = [];
    map[k].push(item);
  });
  return map;
}

function proportions(items: Question[], key: keyof Question): Record<string, number> {
  const counts: Record<string, number> = {};
  items.forEach((q) => {
    const k = String(q[key]);
    counts[k] = (counts[k] || 0) + 1;
  });
  const n = items.length;
  const result: Record<string, number> = {};
  Object.keys(counts).forEach((k) => (result[k] = counts[k] / n));
  return result;
}

function largestRemainderQuotas(
  byChapter: Record<string, Question[]>,
  total: number,
): Record<string, number> {
  const chapters = Object.keys(byChapter);
  const bankSize = Object.values(byChapter).reduce((s, qs) => s + qs.length, 0);

  const exact = chapters.map((c) => ({
    chapter: c,
    value: (byChapter[c].length / bankSize) * total,
  }));

  const quotas: Record<string, number> = {};
  exact.forEach((e) => (quotas[e.chapter] = Math.floor(e.value)));

  let leftover = total - Object.values(quotas).reduce((a, b) => a + b, 0);

  exact
    .map((e) => ({ chapter: e.chapter, remainder: e.value - Math.floor(e.value) }))
    .sort((a, b) => b.remainder - a.remainder)
    .slice(0, leftover)
    .forEach((e) => quotas[e.chapter]++);

  // Guarantee at least 1 per chapter (edge case for very small chapters)
  chapters.forEach((c) => {
    if (quotas[c] === 0) {
      quotas[c] = 1;
      // Take one slot from the chapter with the most allocated
      const biggest = Object.entries(quotas)
        .filter(([ch]) => ch !== c && quotas[ch] > 1)
        .sort((a, b) => b[1] - a[1])[0];
      if (biggest) quotas[biggest[0]]--;
    }
  });

  // Clamp to chapter size
  chapters.forEach((c) => {
    quotas[c] = Math.min(quotas[c], byChapter[c].length);
  });

  return quotas;
}

function sampleChapter(
  questions: Question[],
  quota: number,
  diffProp: Record<string, number>,
): Question[] {
  if (quota >= questions.length) return [...questions];

  const byDiff = groupBy(questions, 'nivelDificuldade');
  const selected: Question[] = [];

  const diffKeys = Object.keys(diffProp);
  const targets: Record<string, number> = {};

  // Assign proportional targets within quota
  diffKeys.forEach((d) => {
    const available = (byDiff[d] || []).length;
    targets[d] = Math.min(Math.floor(diffProp[d] * quota), available);
  });

  // Fill up to quota with whatever is available
  let allocated = Object.values(targets).reduce((a, b) => a + b, 0);
  const sortedByRemainder = diffKeys
    .map((d) => ({
      d,
      remainder: diffProp[d] * quota - Math.floor(diffProp[d] * quota),
      available: (byDiff[d] || []).length - targets[d],
    }))
    .sort((a, b) => b.remainder - a.remainder);

  for (const { d, available } of sortedByRemainder) {
    if (allocated >= quota) break;
    if (available > 0) {
      targets[d]++;
      allocated++;
    }
  }

  // Sample each difficulty group
  diffKeys.forEach((d) => {
    const pool = shuffle(byDiff[d] || []);
    selected.push(...pool.slice(0, targets[d]));
  });

  // Fill any remaining slots with whatever is left
  const usedIds = new Set(selected.map((q) => q.id));
  const leftover = shuffle(questions.filter((q) => !usedIds.has(q.id)));
  selected.push(...leftover.slice(0, quota - selected.length));

  return selected;
}

function isBalanced(
  selected: Question[],
  diffProp: Record<string, number>,
  typeProp: Record<string, number>,
  tolerance: number,
): boolean {
  const n = selected.length;
  const curDiff = proportions(selected, 'nivelDificuldade');
  const curType = proportions(selected, 'tipo');

  return (
    Object.keys(diffProp).every(
      (k) => Math.abs((curDiff[k] || 0) - diffProp[k]) <= tolerance,
    ) &&
    Object.keys(typeProp).every(
      (k) => Math.abs((curType[k] || 0) - typeProp[k]) <= tolerance,
    ) &&
    n > 0
  );
}

function correctBalance(
  selected: Question[],
  bank: Question[],
  diffProp: Record<string, number>,
  typeProp: Record<string, number>,
): void {
  const TOLERANCE = 0.05;
  const MAX_ATTEMPTS = selected.length * 5;

  const selectedIds = new Set(selected.map((q) => q.id));
  const notSelectedByChapter: Record<string, Question[]> = {};
  bank
    .filter((q) => !selectedIds.has(q.id))
    .forEach((q) => {
      if (!notSelectedByChapter[q.capitulo]) notSelectedByChapter[q.capitulo] = [];
      notSelectedByChapter[q.capitulo].push(q);
    });

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    if (isBalanced(selected, diffProp, typeProp, TOLERANCE)) break;

    const removeIdx = Math.floor(Math.random() * selected.length);
    const toRemove = selected[removeIdx];
    const pool = notSelectedByChapter[toRemove.capitulo];

    if (!pool || pool.length === 0) continue;

    const addIdx = Math.floor(Math.random() * pool.length);
    const toAdd = pool[addIdx];

    selected[removeIdx] = toAdd;
    pool.splice(addIdx, 1);
    notSelectedByChapter[toRemove.capitulo].push(toRemove);
  }
}

export function selectQuestions(bank: Question[]): Question[] {
  const n = Math.min(QUIZ_SIZE, bank.length);

  if (bank.length < QUIZ_SIZE) {
    console.warn(
      `selectQuestions: bank has only ${bank.length} questions; returning all ${bank.length}`,
    );
    return shuffle(bank);
  }

  const diffProp = proportions(bank, 'nivelDificuldade');
  const typeProp = proportions(bank, 'tipo');

  const byChapter = groupBy(bank, 'capitulo');
  const quotas = largestRemainderQuotas(byChapter, n);

  const selected: Question[] = [];
  for (const [chapter, questions] of Object.entries(byChapter)) {
    selected.push(...sampleChapter(shuffle(questions), quotas[chapter], diffProp));
  }

  correctBalance(selected, bank, diffProp, typeProp);

  return shuffle(selected);
}
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm run test -- tests/lib/selectQuestions.test.ts
```

Expected: **7 tests pass**.

> Note: The "repeated calls produce different orderings" test is probabilistic — if it fails on a single run (astronomically unlikely), re-run once before concluding there's a bug.

- [ ] **Step 5: Run the full suite to confirm no regressions**

```bash
npm run test
```

Expected: all test files pass (scaffold + validateData + i18n + scoring + selectQuestions).

- [ ] **Step 6: Commit**

```bash
git add src/lib/selectQuestions.ts tests/lib/selectQuestions.test.ts
git commit -m "feat: add selectQuestions with LRM chapter quotas and difficulty balancing"
```

---

### Task 4: Lint + build gate

- [ ] **Step 1: Lint**

```bash
npm run lint
```

Expected: 0 errors (the existing `react-refresh` warning on `LanguageContext.tsx` is acceptable).

- [ ] **Step 2: Build**

```bash
npm run build
```

Expected: build succeeds.

- [ ] **Step 3: Final commit if any lint auto-fixes were needed**

If lint changed nothing, skip. Otherwise:

```bash
git add -A
git commit -m "chore: fix lint issues in question selection engine"
```

---

### Task 5: Verify branch

- [ ] **Step 1: Confirm log**

```bash
git log --oneline
```

Expected (newest first):
```
<hash> feat: add selectQuestions with LRM chapter quotas and difficulty balancing
<hash> feat: add scoring.ts with calculateResult and quiz constants
<hash> chore: merge feat/i18n-foundation into main
...
```

- [ ] **Step 2: Push**

```bash
git push -u origin feat/question-selection-engine
```
