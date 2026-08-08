# Quiz Runner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the quiz screen — one question at a time, True/False answers, Prev/Next navigation, progress indicator, and a Finish button with an unanswered-questions warning.

**Architecture:** `QuizRunner` is a self-contained component that receives the already-selected `questions` array and an `onFinish` callback; it owns current-index and answers state internally. `App.tsx` is refactored to an inner `AppContent` component (which can call `useLanguage()`) so it can run `selectQuestions`/`shuffleArray` at start time. Sign-question images are wired up via a new `src/assets/signs/index.ts` map (empty for now; images added in later PRs). `shuffleArray` is exported from `selectQuestions.ts` so `AppContent` can use it for the full-bank shuffle without duplicating logic.

**Tech Stack:** React 18, TypeScript 5, Tailwind CSS 3, Vitest 2 + React Testing Library 16.

---

## Existing code this plan builds on

- `src/lib/selectQuestions.ts` — exports `selectQuestions(bank)`; private `shuffle` becomes exported `shuffleArray`
- `src/lib/scoring.ts` — exports `QUIZ_SIZE`, `QuizMode`, `calculateResult`
- `src/lib/LanguageContext.tsx` — `useLanguage()` gives `{ language, ui, questions, setLanguage }`
- `src/locales/ui.pt.json` — `quiz.progress` (`{current}` / `{total}`), `quiz.trueButton`, `quiz.falseButton`, `quiz.prevButton`, `quiz.nextButton`, `quiz.finishButton`, `quiz.unansweredWarning` (`{count}`)
- `src/features/setup/SetupScreen.tsx` — calls `onStart(mode)` on click
- `src/App.tsx` — currently renders `LanguageProvider > SetupScreen | "quiz coming soon"` with screen state in `App()`; needs refactor to `AppContent`

---

## Files

- Modify: `src/lib/selectQuestions.ts` — export `shuffleArray`
- Create: `src/assets/signs/index.ts` — empty sign-image map
- Create: `src/features/quiz/QuizRunner.tsx` — quiz screen component
- Modify: `src/App.tsx` — refactor to `AppContent`, wire `QuizRunner`
- Create: `tests/features/quiz/QuizRunner.test.tsx`

---

### Task 1: Create branch

- [ ] **Step 1: Create feature branch**

```bash
git checkout main
git checkout -b feat/quiz-runner
```

---

### Task 2: Export `shuffleArray` from `selectQuestions.ts`

**Files:**
- Modify: `src/lib/selectQuestions.ts`

The internal `shuffle` function is already correct Fisher-Yates. This task just makes it public so `AppContent` can use it for the completo-mode full-bank shuffle.

- [ ] **Step 1: Replace the file**

Replace `src/lib/selectQuestions.ts` with the following (only change: `function shuffle` → `export function shuffleArray`, and all internal call sites updated):

```typescript
import type { Question } from '../types/question';
import { QUIZ_SIZE } from './scoring';

export function shuffleArray<T>(arr: T[]): T[] {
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

  const leftover = total - Object.values(quotas).reduce((a, b) => a + b, 0);

  exact
    .map((e) => ({ chapter: e.chapter, remainder: e.value - Math.floor(e.value) }))
    .sort((a, b) => b.remainder - a.remainder)
    .slice(0, leftover)
    .forEach((e) => quotas[e.chapter]++);

  // Guarantee at least 1 per chapter (edge case for very small chapters)
  chapters.forEach((c) => {
    if (quotas[c] === 0) {
      quotas[c] = 1;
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

  diffKeys.forEach((d) => {
    const available = (byDiff[d] || []).length;
    targets[d] = Math.min(Math.floor(diffProp[d] * quota), available);
  });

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

  diffKeys.forEach((d) => {
    const pool = shuffleArray(byDiff[d] || []);
    selected.push(...pool.slice(0, targets[d]));
  });

  const usedIds = new Set(selected.map((q) => q.id));
  const leftover = shuffleArray(questions.filter((q) => !usedIds.has(q.id)));
  selected.push(...leftover.slice(0, quota - selected.length));

  return selected;
}

function isBalanced(
  selected: Question[],
  diffProp: Record<string, number>,
  typeProp: Record<string, number>,
  tolerance: number,
): boolean {
  const curDiff = proportions(selected, 'nivelDificuldade');
  const curType = proportions(selected, 'tipo');

  return (
    selected.length > 0 &&
    Object.keys(diffProp).every(
      (k) => Math.abs((curDiff[k] || 0) - diffProp[k]) <= tolerance,
    ) &&
    Object.keys(typeProp).every(
      (k) => Math.abs((curType[k] || 0) - typeProp[k]) <= tolerance,
    )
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
  if (bank.length < QUIZ_SIZE) {
    console.warn(
      `selectQuestions: bank has only ${bank.length} questions; returning all ${bank.length}`,
    );
    return shuffleArray(bank);
  }

  const diffProp = proportions(bank, 'nivelDificuldade');
  const typeProp = proportions(bank, 'tipo');

  const byChapter = groupBy(bank, 'capitulo');
  const quotas = largestRemainderQuotas(byChapter, QUIZ_SIZE);

  const selected: Question[] = [];
  for (const [chapter, questions] of Object.entries(byChapter)) {
    selected.push(...sampleChapter(shuffleArray(questions), quotas[chapter], diffProp));
  }

  correctBalance(selected, bank, diffProp, typeProp);

  return shuffleArray(selected);
}
```

- [ ] **Step 2: Run existing selectQuestions tests to confirm nothing broke**

```bash
npm run test -- tests/lib/selectQuestions.test.ts
```

Expected: **7 tests pass**.

- [ ] **Step 3: Commit**

```bash
git add src/lib/selectQuestions.ts
git commit -m "refactor: export shuffleArray from selectQuestions for use in App"
```

---

### Task 3: Create sign-image index

**Files:**
- Create: `src/assets/signs/index.ts`

- [ ] **Step 1: Create the file**

```typescript
const signImages: Record<number, string> = {};
export default signImages;
```

- [ ] **Step 2: Commit**

```bash
git add src/assets/signs/index.ts
git commit -m "feat: add empty sign-image index (images populated in future PRs)"
```

---

### Task 4: QuizRunner component — tests first (TDD)

**Files:**
- Create: `tests/features/quiz/QuizRunner.test.tsx` (write first)
- Create: `src/features/quiz/QuizRunner.tsx`

- [ ] **Step 1: Write failing tests**

Create `tests/features/quiz/QuizRunner.test.tsx`:

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../../src/lib/LanguageContext';
import { QuizRunner } from '../../../src/features/quiz/QuizRunner';
import type { Question } from '../../../src/types/question';
import type { QuizMode } from '../../../src/lib/scoring';

function makeQ(id: number, correct: boolean, categoria: 'geral' | 'sign' = 'geral'): Question {
  return {
    id,
    capitulo: 'Cap 1',
    paginaReferencia: '1',
    pergunta: `Pergunta ${id}`,
    respostaCorreta: correct,
    nivelDificuldade: 'Medio',
    tipo: 'Padrao',
    categoria,
  };
}

const THREE_QS: Question[] = [makeQ(1, true), makeQ(2, false), makeQ(3, true)];

function renderQuiz(
  questions: Question[] = THREE_QS,
  mode: QuizMode = 'simples',
  onFinish = vi.fn(),
) {
  return render(
    <LanguageProvider>
      <QuizRunner questions={questions} mode={mode} onFinish={onFinish} />
    </LanguageProvider>,
  );
}

describe('QuizRunner', () => {
  it('renders progress for first question', () => {
    renderQuiz();
    expect(screen.getByText(/pergunta 1 de 3/i)).toBeInTheDocument();
  });

  it('renders question text', () => {
    renderQuiz();
    expect(screen.getByText('Pergunta 1')).toBeInTheDocument();
  });

  it('renders True and False buttons', () => {
    renderQuiz();
    expect(screen.getByRole('button', { name: /verdadeiro/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /falso/i })).toBeInTheDocument();
  });

  it('Prev button is disabled on first question', () => {
    renderQuiz();
    expect(screen.getByRole('button', { name: /anterior/i })).toBeDisabled();
  });

  it('Next button is not shown on a single-question bank', () => {
    renderQuiz([makeQ(1, true)]);
    expect(screen.queryByRole('button', { name: /próximo/i })).not.toBeInTheDocument();
  });

  it('Next button advances to second question', () => {
    renderQuiz();
    fireEvent.click(screen.getByRole('button', { name: /próximo/i }));
    expect(screen.getByText(/pergunta 2 de 3/i)).toBeInTheDocument();
    expect(screen.getByText('Pergunta 2')).toBeInTheDocument();
  });

  it('Prev button goes back after advancing', () => {
    renderQuiz();
    fireEvent.click(screen.getByRole('button', { name: /próximo/i }));
    fireEvent.click(screen.getByRole('button', { name: /anterior/i }));
    expect(screen.getByText(/pergunta 1 de 3/i)).toBeInTheDocument();
  });

  it('clicking True marks button as pressed', () => {
    renderQuiz();
    const trueBtn = screen.getByRole('button', { name: /verdadeiro/i });
    expect(trueBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(trueBtn);
    expect(trueBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('clicking False marks button as pressed', () => {
    renderQuiz();
    const falseBtn = screen.getByRole('button', { name: /falso/i });
    expect(falseBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(falseBtn);
    expect(falseBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('recorded answer persists when revisiting question', () => {
    renderQuiz();
    fireEvent.click(screen.getByRole('button', { name: /verdadeiro/i }));
    fireEvent.click(screen.getByRole('button', { name: /próximo/i }));
    fireEvent.click(screen.getByRole('button', { name: /anterior/i }));
    expect(screen.getByRole('button', { name: /verdadeiro/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('does not call onFinish when user cancels unanswered warning', () => {
    const onFinish = vi.fn();
    vi.stubGlobal('confirm', () => false);
    renderQuiz(THREE_QS, 'simples', onFinish);
    fireEvent.click(screen.getByRole('button', { name: /finalizar/i }));
    expect(onFinish).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('calls onFinish with correct answers map when user confirms', () => {
    const onFinish = vi.fn();
    vi.stubGlobal('confirm', () => true);
    renderQuiz(THREE_QS, 'simples', onFinish);
    fireEvent.click(screen.getByRole('button', { name: /verdadeiro/i }));
    fireEvent.click(screen.getByRole('button', { name: /finalizar/i }));
    expect(onFinish).toHaveBeenCalledOnce();
    const answers = onFinish.mock.calls[0][0] as Map<number, boolean | null>;
    expect(answers.get(1)).toBe(true);
    vi.unstubAllGlobals();
  });

  it('calls onFinish without confirm when all questions are answered', () => {
    const onFinish = vi.fn();
    const confirmSpy = vi.spyOn(window, 'confirm');
    renderQuiz([makeQ(1, true)], 'simples', onFinish);
    fireEvent.click(screen.getByRole('button', { name: /verdadeiro/i }));
    fireEvent.click(screen.getByRole('button', { name: /finalizar/i }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(onFinish).toHaveBeenCalledOnce();
    confirmSpy.mockRestore();
  });

  it('sign question shows placeholder when no image is mapped', () => {
    renderQuiz([makeQ(1, true, 'sign')]);
    expect(screen.getByTestId('sign-placeholder')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run — expect failure**

```bash
npm run test -- tests/features/quiz/QuizRunner.test.tsx
```

Expected: FAIL — `QuizRunner` module does not exist.

- [ ] **Step 3: Implement `src/features/quiz/QuizRunner.tsx`**

```tsx
import { useState } from 'react';
import { useLanguage } from '../../lib/LanguageContext';
import signImages from '../../assets/signs/index';
import type { Question } from '../../types/question';
import type { QuizMode } from '../../lib/scoring';

interface QuizRunnerProps {
  questions: Question[];
  mode: QuizMode;
  onFinish: (answers: Map<number, boolean | null>) => void;
}

function formatStr(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (s, [k, v]) => s.replace(`{${k}}`, String(v)),
    template,
  );
}

function SignImage({ id }: { id: number }) {
  const [failed, setFailed] = useState(false);
  const src = signImages[id];

  if (!src || failed) {
    return (
      <div
        data-testid="sign-placeholder"
        className="mx-auto flex h-24 w-24 items-center justify-center rounded-lg bg-gray-100"
        aria-hidden="true"
      >
        <span className="text-4xl">🚦</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      onError={() => setFailed(true)}
      className="mx-auto max-h-32 object-contain"
    />
  );
}

export function QuizRunner({ questions, onFinish }: QuizRunnerProps) {
  const { ui } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<number, boolean | null>>(new Map());

  const question = questions[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === questions.length - 1;

  function handleAnswer(value: boolean) {
    setAnswers((prev) => new Map(prev).set(question.id, value));
  }

  function handleFinishClick() {
    const unanswered = questions.filter((q) => answers.get(q.id) == null).length;
    if (unanswered > 0) {
      const msg = formatStr(ui.quiz.unansweredWarning, { count: unanswered });
      if (!window.confirm(msg)) return;
    }
    onFinish(answers);
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-lg p-8 flex flex-col gap-6">
        <p className="text-sm text-gray-500 text-center">
          {formatStr(ui.quiz.progress, { current: currentIndex + 1, total: questions.length })}
        </p>

        {question.categoria === 'sign' && <SignImage id={question.id} />}

        <p className="text-lg font-medium text-gray-800 text-center">{question.pergunta}</p>

        <div className="flex gap-4">
          <button
            onClick={() => handleAnswer(true)}
            aria-pressed={answers.get(question.id) === true}
            className={`flex-1 rounded-lg border-2 py-3 font-semibold transition-colors ${
              answers.get(question.id) === true
                ? 'border-green-500 bg-green-50 text-green-700'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            {ui.quiz.trueButton}
          </button>
          <button
            onClick={() => handleAnswer(false)}
            aria-pressed={answers.get(question.id) === false}
            className={`flex-1 rounded-lg border-2 py-3 font-semibold transition-colors ${
              answers.get(question.id) === false
                ? 'border-red-500 bg-red-50 text-red-700'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            {ui.quiz.falseButton}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <button
            onClick={() => setCurrentIndex((i) => i - 1)}
            disabled={isFirst}
            className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {ui.quiz.prevButton}
          </button>
          <div className="flex gap-2">
            {!isLast && (
              <button
                onClick={() => setCurrentIndex((i) => i + 1)}
                className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
              >
                {ui.quiz.nextButton}
              </button>
            )}
            <button
              onClick={handleFinishClick}
              className="rounded-lg bg-gray-700 px-4 py-2 font-semibold text-white hover:bg-gray-800"
            >
              {ui.quiz.finishButton}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm run test -- tests/features/quiz/QuizRunner.test.tsx
```

Expected: **13 tests pass**.

- [ ] **Step 5: Commit**

```bash
git add src/features/quiz/QuizRunner.tsx tests/features/quiz/QuizRunner.test.tsx
git commit -m "feat: add QuizRunner component with navigation and answer tracking"
```

---

### Task 5: Wire QuizRunner into App.tsx

**Files:**
- Modify: `src/App.tsx`

`App()` currently calls state hooks at the top level but cannot call `useLanguage()` because it is the parent of `LanguageProvider`. This task splits it into an outer `App` (just renders `LanguageProvider`) and an inner `AppContent` (uses `useLanguage()` to get the question bank, runs `selectQuestions`/`shuffleArray` on start, and renders the correct screen).

- [ ] **Step 1: Replace `src/App.tsx`**

```tsx
import { useState } from 'react';
import { LanguageProvider } from './lib/LanguageContext';
import { useLanguage } from './lib/LanguageContext';
import { SetupScreen } from './features/setup/SetupScreen';
import { QuizRunner } from './features/quiz/QuizRunner';
import { selectQuestions, shuffleArray } from './lib/selectQuestions';
import type { QuizMode } from './lib/scoring';
import type { Question } from './types/question';

type AppScreen = 'setup' | 'quiz' | 'results';

function AppContent() {
  const { questions } = useLanguage();
  const [screen, setScreen] = useState<AppScreen>('setup');
  const [quizMode, setQuizMode] = useState<QuizMode>('simples');
  const [selectedQuestions, setSelectedQuestions] = useState<Question[]>([]);

  function handleStart(mode: QuizMode) {
    const selected =
      mode === 'simples' ? selectQuestions(questions) : shuffleArray([...questions]);
    setSelectedQuestions(selected);
    setQuizMode(mode);
    setScreen('quiz');
  }

  function handleFinish(_answers: Map<number, boolean | null>) {
    setScreen('results');
  }

  return (
    <>
      {screen === 'setup' && <SetupScreen onStart={handleStart} />}
      {screen === 'quiz' && (
        <QuizRunner questions={selectedQuestions} mode={quizMode} onFinish={handleFinish} />
      )}
      {screen === 'results' && (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <p className="text-gray-600">Results coming soon (mode: {quizMode})</p>
        </div>
      )}
    </>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

export default App;
```

- [ ] **Step 2: Start dev server and verify manually**

```bash
npm run dev
```

Open `http://localhost:5173` and verify:
- Setup screen renders.
- Start with "Simulado Simples" → quiz loads 95 questions, progress shows "Pergunta 1 de 95".
- True/False buttons highlight on click.
- Next/Prev navigation works; Prev is disabled on Q1.
- Finishing with unanswered questions shows a confirmation dialog.
- After confirming, "Results coming soon" placeholder appears.
- Start with "Simulado Completo" → quiz loads all 583 questions, progress shows "Pergunta 1 de 583".

Stop the dev server (`Ctrl+C`).

- [ ] **Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire QuizRunner into App with question selection on start"
```

---

### Task 6: Full test suite + lint + build gate

- [ ] **Step 1: Run full test suite**

```bash
npm run test
```

Expected: all test files pass (scaffold + validateData + i18n + scoring + selectQuestions + SetupScreen + QuizRunner).

- [ ] **Step 2: Lint**

```bash
npm run lint
```

Expected: 0 errors (the existing `react-refresh` warning on `LanguageContext.tsx` is acceptable).

- [ ] **Step 3: Build**

```bash
npm run build
```

Expected: build succeeds.

- [ ] **Step 4: Commit lint fixes if any**

If lint changed nothing, skip. Otherwise:

```bash
git add -A
git commit -m "chore: fix lint issues in quiz runner"
```

---

### Task 7: Verify branch and push

- [ ] **Step 1: Confirm log**

```bash
git log --oneline
```

Expected (newest first):
```
<hash> feat: wire QuizRunner into App with question selection on start
<hash> feat: add QuizRunner component with navigation and answer tracking
<hash> feat: add empty sign-image index (images populated in future PRs)
<hash> refactor: export shuffleArray from selectQuestions for use in App
<hash> feat: wire SetupScreen into App with screen state management  ← last main commit
...
```

- [ ] **Step 2: Push**

```bash
git push -u origin feat/quiz-runner
```
