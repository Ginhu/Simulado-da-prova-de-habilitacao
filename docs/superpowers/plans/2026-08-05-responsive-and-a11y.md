# Responsive & Accessibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add WCAG-compliant accessibility attributes and mobile-first responsive polish to all three screens (SetupScreen, QuizRunner, ResultsModal).

**Architecture:** Each screen gets three categories of fix: (1) semantic landmarks (`<main>`), (2) ARIA attributes (`aria-live`, `aria-atomic`) and explicit `type="button"` on buttons, (3) visual polish (focus rings, contrast, responsive stacking). Tests cover the attribute-level changes; visual/responsive changes are verified by smoke test.

**Tech Stack:** React 18, TypeScript 5, Tailwind CSS 3, Vitest 2 + React Testing Library 16.

---

## Existing code this plan builds on

- `src/features/setup/SetupScreen.tsx` — setup screen, 1 button, 2 labeled selects, `<h1>` title
- `src/features/quiz/QuizRunner.tsx` — quiz screen, 5 buttons (True, False, Prev, Next, Finish), progress text
- `src/features/results/ResultsModal.tsx` — results screen, 2 buttons (Retry, NewQuiz), wrong-answers list
- `tests/features/setup/SetupScreen.test.tsx` — 6 existing tests, all passing
- `tests/features/quiz/QuizRunner.test.tsx` — 14 existing tests, all passing
- `tests/features/results/ResultsModal.test.tsx` — 13 existing tests, all passing

---

## What changes and why

| File | Changes |
|------|---------|
| `SetupScreen.tsx` | `<main>` landmark; `type="button"` + focus ring on Start button |
| `QuizRunner.tsx` | `<main>` landmark; `aria-live="polite" aria-atomic="true"` on progress; `<h1>` on question text; `type="button"` + focus rings on all 5 buttons; `p-6 sm:p-8` on card |
| `ResultsModal.tsx` | `<main>` landmark; `<h1>` on score; `type="button"` + focus rings on Retry and NewQuiz; `text-gray-500` (was `text-gray-400`) for contrast; `flex-col sm:flex-row` for button row on mobile; `p-6 sm:p-8` on card |
| Test files (3) | New tests for `<main>` landmark, `type="button"`, `aria-live`/`aria-atomic` |

---

## Files

- Modify: `src/features/setup/SetupScreen.tsx`
- Modify: `src/features/quiz/QuizRunner.tsx`
- Modify: `src/features/results/ResultsModal.tsx`
- Modify: `tests/features/setup/SetupScreen.test.tsx`
- Modify: `tests/features/quiz/QuizRunner.test.tsx`
- Modify: `tests/features/results/ResultsModal.test.tsx`

---

### Task 1: Create branch

- [ ] **Step 1: Create feature branch**

```bash
git checkout main
git checkout -b chore/responsive-and-a11y
```

---

### Task 2: SetupScreen — accessibility tests + fixes

**Files:**
- Modify: `tests/features/setup/SetupScreen.test.tsx`
- Modify: `src/features/setup/SetupScreen.tsx`

- [ ] **Step 1: Add failing tests to SetupScreen.test.tsx**

Append these two `it` blocks inside the existing `describe('SetupScreen', ...)` block, after the last existing test:

```tsx
  it('renders a main landmark', () => {
    renderSetup();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('Start button has type="button"', () => {
    renderSetup();
    expect(screen.getByRole('button', { name: /iniciar/i })).toHaveAttribute('type', 'button');
  });
```

- [ ] **Step 2: Run — expect failure**

```bash
npm run test -- tests/features/setup/SetupScreen.test.tsx
```

Expected: **2 failures** — `main` landmark not found, `type` attribute not present.

- [ ] **Step 3: Implement SetupScreen.tsx**

Replace the entire file:

```tsx
import { useState } from 'react';
import { useLanguage } from '../../lib/LanguageContext';
import { SUPPORTED_LANGUAGES, LANGUAGE_LABELS } from '../../lib/i18n';
import type { Language } from '../../lib/i18n';
import type { QuizMode } from '../../lib/scoring';

interface SetupScreenProps {
  onStart: (mode: QuizMode) => void;
}

export function SetupScreen({ onStart }: SetupScreenProps) {
  const { ui, language, setLanguage } = useLanguage();
  const [mode, setMode] = useState<QuizMode>('simples');

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-sm p-8 flex flex-col gap-6">
        <h1 className="text-2xl font-bold text-gray-800 text-center">{ui.setup.title}</h1>

        <div className="flex flex-col gap-1">
          <label htmlFor="lang-select" className="text-sm font-medium text-gray-600">
            {ui.setup.languageLabel}
          </label>
          <select
            id="lang-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {LANGUAGE_LABELS[lang]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="mode-select" className="text-sm font-medium text-gray-600">
            {ui.setup.modeLabel}
          </label>
          <select
            id="mode-select"
            value={mode}
            onChange={(e) => setMode(e.target.value as QuizMode)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="simples">{ui.setup.modeSimple}</option>
            <option value="completo">{ui.setup.modeFull}</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => onStart(mode)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          {ui.setup.startButton}
        </button>
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm run test -- tests/features/setup/SetupScreen.test.tsx
```

Expected: **8 tests pass**.

- [ ] **Step 5: Commit**

```bash
git add src/features/setup/SetupScreen.tsx tests/features/setup/SetupScreen.test.tsx
git commit -m "chore: add main landmark, type=button, focus ring to SetupScreen"
```

---

### Task 3: QuizRunner — accessibility tests + fixes

**Files:**
- Modify: `tests/features/quiz/QuizRunner.test.tsx`
- Modify: `src/features/quiz/QuizRunner.tsx`

- [ ] **Step 1: Add failing tests to QuizRunner.test.tsx**

Append these three `it` blocks inside the existing `describe('QuizRunner', ...)` block, after the last existing test:

```tsx
  it('renders a main landmark', () => {
    renderQuiz();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('progress indicator has aria-live="polite" and aria-atomic="true"', () => {
    renderQuiz();
    const progress = screen.getByText(/pergunta 1 de 3/i);
    expect(progress).toHaveAttribute('aria-live', 'polite');
    expect(progress).toHaveAttribute('aria-atomic', 'true');
  });

  it('all buttons have type="button"', () => {
    renderQuiz();
    screen.getAllByRole('button').forEach((btn) => {
      expect(btn).toHaveAttribute('type', 'button');
    });
  });
```

- [ ] **Step 2: Run — expect failure**

```bash
npm run test -- tests/features/quiz/QuizRunner.test.tsx
```

Expected: **3 failures** — `main` not found, `aria-live` missing, `type` attribute missing.

- [ ] **Step 3: Implement QuizRunner.tsx**

Replace the entire file:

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
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-lg p-6 sm:p-8 flex flex-col gap-6">
        <p
          className="text-sm text-gray-500 text-center"
          aria-live="polite"
          aria-atomic="true"
        >
          {formatStr(ui.quiz.progress, { current: currentIndex + 1, total: questions.length })}
        </p>

        {question.categoria === 'sign' && <SignImage id={question.id} />}

        <h1 className="text-lg font-medium text-gray-800 text-center">{question.pergunta}</h1>

        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => handleAnswer(true)}
            aria-pressed={answers.get(question.id) === true}
            className={`flex-1 rounded-lg border-2 py-3 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
              answers.get(question.id) === true
                ? 'border-green-500 bg-green-50 text-green-700'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            {ui.quiz.trueButton}
          </button>
          <button
            type="button"
            onClick={() => handleAnswer(false)}
            aria-pressed={answers.get(question.id) === false}
            className={`flex-1 rounded-lg border-2 py-3 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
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
            type="button"
            onClick={() => setCurrentIndex((i) => i - 1)}
            disabled={isFirst}
            className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {ui.quiz.prevButton}
          </button>
          <div className="flex gap-2">
            {!isLast && (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => i + 1)}
                className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                {ui.quiz.nextButton}
              </button>
            )}
            <button
              type="button"
              onClick={handleFinishClick}
              className="rounded-lg bg-gray-700 px-4 py-2 font-semibold text-white hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-500 focus-visible:ring-offset-2"
            >
              {ui.quiz.finishButton}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm run test -- tests/features/quiz/QuizRunner.test.tsx
```

Expected: **17 tests pass**.

- [ ] **Step 5: Commit**

```bash
git add src/features/quiz/QuizRunner.tsx tests/features/quiz/QuizRunner.test.tsx
git commit -m "chore: add main landmark, aria-live, type=button, focus rings to QuizRunner"
```

---

### Task 4: ResultsModal — accessibility tests + fixes + responsive

**Files:**
- Modify: `tests/features/results/ResultsModal.test.tsx`
- Modify: `src/features/results/ResultsModal.tsx`

- [ ] **Step 1: Add failing tests to ResultsModal.test.tsx**

Append these two `it` blocks inside the existing `describe('ResultsModal', ...)` block, after the last existing test:

```tsx
  it('renders a main landmark', () => {
    renderResults();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('all buttons have type="button"', () => {
    renderResults();
    screen.getAllByRole('button').forEach((btn) => {
      expect(btn).toHaveAttribute('type', 'button');
    });
  });
```

- [ ] **Step 2: Run — expect failure**

```bash
npm run test -- tests/features/results/ResultsModal.test.tsx
```

Expected: **2 failures** — `main` not found, `type` attribute missing.

- [ ] **Step 3: Implement ResultsModal.tsx**

Replace the entire file:

```tsx
import { useLanguage } from '../../lib/LanguageContext';
import type { QuizResult } from '../../lib/scoring';

interface ResultsModalProps {
  result: QuizResult;
  onRetry: () => void;
  onNewQuiz: () => void;
}

function formatStr(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (s, [k, v]) => s.replace(`{${k}}`, String(v)),
    template,
  );
}

export function ResultsModal({ result, onRetry, onNewQuiz }: ResultsModalProps) {
  const { ui } = useLanguage();

  function displayAnswer(answer: boolean | null): string {
    if (answer === true) return ui.results.answerTrue;
    if (answer === false) return ui.results.answerFalse;
    return '—';
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-2xl p-6 sm:p-8 flex flex-col gap-6">
        <div className="text-center flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-gray-800">
            {formatStr(ui.results.scoreLabel, { score: result.score, total: result.total })}
          </h1>
          <p
            className={`text-xl font-semibold ${result.passed ? 'text-green-600' : 'text-red-600'}`}
          >
            {result.passed ? ui.results.passLabel : ui.results.failLabel}
          </p>
          <p className="text-sm text-gray-500">
            {result.mode === 'simples'
              ? ui.results.passThresholdSimple
              : ui.results.passThresholdFull}
          </p>
        </div>

        {result.wrongQuestions.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-700 mb-3">
              {ui.results.wrongAnswersHeading}
            </h2>
            <div className="flex flex-col gap-3 max-h-96 overflow-y-auto pr-1">
              {result.wrongQuestions.map(({ question, userAnswer }) => (
                <div key={question.id} className="rounded-lg border border-gray-200 p-4">
                  <p className="mb-1 text-xs text-gray-500">
                    {question.capitulo} · {ui.results.pageRef} {question.paginaReferencia} ·{' '}
                    {question.nivelDificuldade} · {question.tipo}
                  </p>
                  <p className="mb-2 text-sm text-gray-700">{question.pergunta}</p>
                  <div className="flex gap-6 text-sm">
                    <span className="text-red-600">
                      {ui.results.yourAnswer}: {displayAnswer(userAnswer)}
                    </span>
                    <span className="text-green-600">
                      {ui.results.correctAnswer}: {displayAnswer(question.respostaCorreta)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
          <button
            type="button"
            onClick={onRetry}
            className="flex-1 rounded-lg border-2 border-blue-600 px-4 py-3 font-semibold text-blue-600 hover:bg-blue-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {ui.results.retryButton}
          </button>
          <button
            type="button"
            onClick={onNewQuiz}
            className="flex-1 rounded-lg bg-gray-700 px-4 py-3 font-semibold text-white hover:bg-gray-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-500 focus-visible:ring-offset-2"
          >
            {ui.results.newQuizButton}
          </button>
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm run test -- tests/features/results/ResultsModal.test.tsx
```

Expected: **15 tests pass**.

- [ ] **Step 5: Commit**

```bash
git add src/features/results/ResultsModal.tsx tests/features/results/ResultsModal.test.tsx
git commit -m "chore: add main landmark, type=button, focus rings, contrast fix to ResultsModal"
```

---

### Task 5: Full test suite + lint + build gate

- [ ] **Step 1: Run full test suite**

```bash
npm run test
```

Expected: all 8 test files pass (76 tests total: 8 SetupScreen + 17 QuizRunner + 15 ResultsModal + 36 others).

- [ ] **Step 2: Lint**

```bash
npm run lint
```

Expected: 0 errors (the pre-existing warning in LanguageContext.tsx about fast-refresh is a warning, not an error — still acceptable).

- [ ] **Step 3: Build**

```bash
npm run build
```

Expected: build succeeds.

- [ ] **Step 4: Start dev server and smoke test**

```bash
npm run dev
```

Open `http://localhost:5173` and verify on a narrow viewport (DevTools → toggle device toolbar → iPhone SE or similar):

- SetupScreen: Start button has visible focus ring when tabbing to it; card doesn't overflow on narrow screen.
- QuizRunner: True/False buttons side-by-side, fill width; Prev/Next/Finish have visible focus rings on Tab; progress text announces on screen reader (verify aria-live in Elements panel).
- ResultsModal (trigger a failed quiz): Retry and NewQuiz buttons stack vertically on narrow screen; metadata line (`Capítulo · Página`) is legible (gray-500, not faint gray-400).

Stop dev server (`Ctrl+C`).

- [ ] **Step 5: Commit lint fixes if any**

If lint was already clean, skip. Otherwise:

```bash
git add -A
git commit -m "chore: fix lint issues in responsive-and-a11y"
```

---

### Task 6: Verify branch and push

- [ ] **Step 1: Confirm log**

```bash
git log --oneline
```

Expected (newest first):
```
<hash> chore: add main landmark, type=button, focus rings, contrast fix to ResultsModal
<hash> chore: add main landmark, aria-live, type=button, focus rings to QuizRunner
<hash> chore: add main landmark, type=button, focus ring to SetupScreen
<hash> feat: wire ResultsModal into App with calculateResult on finish  ← last main commit
...
```

- [ ] **Step 2: Push**

```bash
git push -u origin chore/responsive-and-a11y
```
