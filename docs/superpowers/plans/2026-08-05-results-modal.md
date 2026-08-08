# Results Modal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the results screen that shows score, pass/fail, the wrong-answers list (with page refs, difficulty, tipo), and Retry/New Quiz buttons.

**Architecture:** `ResultsModal` is a full-screen results view that receives a `QuizResult` object (from `calculateResult`) plus `onRetry`/`onNewQuiz` callbacks — it owns no state. `App.tsx` (`AppContent`) is updated to call `calculateResult` when the quiz finishes, store the result in state, and render `ResultsModal` for the `'results'` screen; `handleRetry` re-runs question selection in the same mode and returns to `'quiz'`; `handleNewQuiz` returns to `'setup'`.

**Tech Stack:** React 18, TypeScript 5, Tailwind CSS 3, Vitest 2 + React Testing Library 16.

---

## Existing code this plan builds on

- `src/lib/scoring.ts` — exports `calculateResult`, `QuizResult`, `WrongQuestion`, `QuizMode`
- `src/lib/LanguageContext.tsx` — `useLanguage()` gives `{ ui }` with `ui.results.*` strings
- `src/locales/ui.pt.json` / `ui.en.json` — `results` section: `scoreLabel ({score}/{total})`, `passLabel`, `failLabel`, `passThresholdSimple`, `passThresholdFull`, `wrongAnswersHeading`, `pageRef`, `yourAnswer`, `correctAnswer`, `answerTrue`, `answerFalse`, `retryButton`, `newQuizButton`
- `src/App.tsx` — `AppContent` with `handleFinish(_answers)` placeholder and `'results'` screen showing "coming soon"
- `src/lib/selectQuestions.ts` — exports `selectQuestions`, `shuffleArray`

---

## Files

- Create: `src/features/results/ResultsModal.tsx`
- Modify: `src/App.tsx`
- Create: `tests/features/results/ResultsModal.test.tsx`

---

### Task 1: Create branch

- [ ] **Step 1: Create feature branch**

```bash
git checkout main
git checkout -b feat/results-modal
```

---

### Task 2: ResultsModal component — tests first (TDD)

**Files:**
- Create: `tests/features/results/ResultsModal.test.tsx` (write first)
- Create: `src/features/results/ResultsModal.tsx`

- [ ] **Step 1: Write failing tests**

Create `tests/features/results/ResultsModal.test.tsx`:

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../../src/lib/LanguageContext';
import { ResultsModal } from '../../../src/features/results/ResultsModal';
import type { QuizResult } from '../../../src/lib/scoring';
import type { Question } from '../../../src/types/question';

function makeQ(id: number, correct: boolean): Question {
  return {
    id,
    capitulo: 'Capítulo 1',
    paginaReferencia: '42',
    pergunta: `Pergunta ${id}`,
    respostaCorreta: correct,
    nivelDificuldade: 'Medio',
    tipo: 'Padrao',
    categoria: 'geral',
  };
}

const PASSED: QuizResult = {
  score: 90,
  total: 95,
  passed: true,
  wrongQuestions: [],
  mode: 'simples',
};

const FAILED: QuizResult = {
  score: 5,
  total: 95,
  passed: false,
  wrongQuestions: [
    { question: makeQ(1, true), userAnswer: false },
    { question: makeQ(2, false), userAnswer: null },
  ],
  mode: 'simples',
};

function renderResults(
  result: QuizResult = PASSED,
  onRetry = vi.fn(),
  onNewQuiz = vi.fn(),
) {
  return render(
    <LanguageProvider>
      <ResultsModal result={result} onRetry={onRetry} onNewQuiz={onNewQuiz} />
    </LanguageProvider>,
  );
}

describe('ResultsModal', () => {
  it('shows formatted score label', () => {
    renderResults();
    expect(screen.getByText(/resultado: 90\/95/i)).toBeInTheDocument();
  });

  it('shows Aprovado when passed', () => {
    renderResults();
    expect(screen.getByText(/aprovado/i)).toBeInTheDocument();
  });

  it('shows Reprovado when failed', () => {
    renderResults(FAILED);
    expect(screen.getByText(/reprovado/i)).toBeInTheDocument();
  });

  it('shows simples pass threshold when mode is simples', () => {
    renderResults();
    expect(screen.getByText(/mínimo 90 acertos/i)).toBeInTheDocument();
  });

  it('shows completo reference threshold when mode is completo', () => {
    renderResults({ ...PASSED, mode: 'completo' });
    expect(screen.getByText(/94,7%/i)).toBeInTheDocument();
  });

  it('does not show wrong answers section when all correct', () => {
    renderResults(PASSED);
    expect(screen.queryByText(/perguntas erradas/i)).not.toBeInTheDocument();
  });

  it('shows wrong answers heading when there are mistakes', () => {
    renderResults(FAILED);
    expect(screen.getByText(/perguntas erradas/i)).toBeInTheDocument();
  });

  it('shows question text for each wrong answer', () => {
    renderResults(FAILED);
    expect(screen.getByText('Pergunta 1')).toBeInTheDocument();
    expect(screen.getByText('Pergunta 2')).toBeInTheDocument();
  });

  it('shows page ref for wrong answers', () => {
    renderResults(FAILED);
    expect(screen.getAllByText(/página 42/i)).toHaveLength(2);
  });

  it('shows user answer and correct answer for each wrong answer', () => {
    renderResults(FAILED);
    expect(screen.getAllByText(/sua resposta/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/resposta correta/i).length).toBeGreaterThan(0);
  });

  it('shows em dash for unanswered questions', () => {
    renderResults(FAILED);
    expect(screen.getByText(/sua resposta: —/i)).toBeInTheDocument();
  });

  it('calls onRetry when Retry button is clicked', () => {
    const onRetry = vi.fn();
    renderResults(PASSED, onRetry);
    fireEvent.click(screen.getByRole('button', { name: /refazer simulado/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('calls onNewQuiz when New Quiz button is clicked', () => {
    const onNewQuiz = vi.fn();
    renderResults(PASSED, vi.fn(), onNewQuiz);
    fireEvent.click(screen.getByRole('button', { name: /novo simulado/i }));
    expect(onNewQuiz).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run — expect failure**

```bash
npm run test -- tests/features/results/ResultsModal.test.tsx
```

Expected: FAIL — `ResultsModal` module does not exist.

- [ ] **Step 3: Implement `src/features/results/ResultsModal.tsx`**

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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-2xl p-8 flex flex-col gap-6">
        <div className="text-center flex flex-col gap-2">
          <p className="text-3xl font-bold text-gray-800">
            {formatStr(ui.results.scoreLabel, { score: result.score, total: result.total })}
          </p>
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
                  <p className="mb-1 text-xs text-gray-400">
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

        <div className="flex gap-4">
          <button
            onClick={onRetry}
            className="flex-1 rounded-lg border-2 border-blue-600 px-4 py-3 font-semibold text-blue-600 hover:bg-blue-50 transition-colors"
          >
            {ui.results.retryButton}
          </button>
          <button
            onClick={onNewQuiz}
            className="flex-1 rounded-lg bg-gray-700 px-4 py-3 font-semibold text-white hover:bg-gray-800 transition-colors"
          >
            {ui.results.newQuizButton}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm run test -- tests/features/results/ResultsModal.test.tsx
```

Expected: **13 tests pass**.

- [ ] **Step 5: Commit**

```bash
git add src/features/results/ResultsModal.tsx tests/features/results/ResultsModal.test.tsx
git commit -m "feat: add ResultsModal with score, pass/fail, and wrong answers list"
```

---

### Task 3: Wire ResultsModal into App.tsx

**Files:**
- Modify: `src/App.tsx`

Replace the entire file. Changes from current version: `handleFinish` now calls `calculateResult`; new `handleRetry` and `handleNewQuiz` functions; `quizResult` state added; results screen renders `ResultsModal`.

- [ ] **Step 1: Replace `src/App.tsx`**

```tsx
import { useState } from 'react';
import { LanguageProvider, useLanguage } from './lib/LanguageContext';
import { SetupScreen } from './features/setup/SetupScreen';
import { QuizRunner } from './features/quiz/QuizRunner';
import { ResultsModal } from './features/results/ResultsModal';
import { selectQuestions, shuffleArray } from './lib/selectQuestions';
import { calculateResult } from './lib/scoring';
import type { QuizMode, QuizResult } from './lib/scoring';
import type { Question } from './types/question';

type AppScreen = 'setup' | 'quiz' | 'results';

function AppContent() {
  const { questions } = useLanguage();
  const [screen, setScreen] = useState<AppScreen>('setup');
  const [quizMode, setQuizMode] = useState<QuizMode>('simples');
  const [selectedQuestions, setSelectedQuestions] = useState<Question[]>([]);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);

  function pickQuestions(mode: QuizMode): Question[] {
    return mode === 'simples' ? selectQuestions(questions) : shuffleArray([...questions]);
  }

  function handleStart(mode: QuizMode) {
    setSelectedQuestions(pickQuestions(mode));
    setQuizMode(mode);
    setScreen('quiz');
  }

  function handleFinish(answers: Map<number, boolean | null>) {
    setQuizResult(calculateResult(selectedQuestions, answers, quizMode));
    setScreen('results');
  }

  function handleRetry() {
    setSelectedQuestions(pickQuestions(quizMode));
    setQuizResult(null);
    setScreen('quiz');
  }

  function handleNewQuiz() {
    setQuizResult(null);
    setScreen('setup');
  }

  return (
    <>
      {screen === 'setup' && <SetupScreen onStart={handleStart} />}
      {screen === 'quiz' && (
        <QuizRunner questions={selectedQuestions} mode={quizMode} onFinish={handleFinish} />
      )}
      {screen === 'results' && quizResult && (
        <ResultsModal result={quizResult} onRetry={handleRetry} onNewQuiz={handleNewQuiz} />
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

Open `http://localhost:5173` and verify end-to-end:
- Setup → Start Simples → answer some questions → Finish (confirm warning) → results screen shows score, Aprovado/Reprovado, wrong answers list with page refs.
- "Refazer simulado" button → new quiz in the same mode starts immediately.
- "Novo simulado" button → returns to Setup screen.
- Repeat with Completo mode — result should show "Referência: ~94,7%..." threshold text.

Stop dev server (`Ctrl+C`).

- [ ] **Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire ResultsModal into App with calculateResult on finish"
```

---

### Task 4: Full test suite + lint + build gate

- [ ] **Step 1: Run full test suite**

```bash
npm run test
```

Expected: all test files pass (scaffold + validateData + i18n + scoring + selectQuestions + SetupScreen + QuizRunner + ResultsModal).

- [ ] **Step 2: Lint**

```bash
npm run lint
```

Expected: 0 errors.

- [ ] **Step 3: Build**

```bash
npm run build
```

Expected: build succeeds.

- [ ] **Step 4: Commit lint fixes if any**

If lint changed nothing, skip. Otherwise:

```bash
git add -A
git commit -m "chore: fix lint issues in results modal"
```

---

### Task 5: Verify branch and push

- [ ] **Step 1: Confirm log**

```bash
git log --oneline
```

Expected (newest first):
```
<hash> feat: wire ResultsModal into App with calculateResult on finish
<hash> feat: add ResultsModal with score, pass/fail, and wrong answers list
<hash> chore: allow underscore-prefixed unused vars in ESLint config  ← last main commit
...
```

- [ ] **Step 2: Push**

```bash
git push -u origin feat/results-modal
```
