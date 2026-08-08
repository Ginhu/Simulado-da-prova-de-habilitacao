# Setup Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the setup screen where the user picks a language and quiz mode before starting the quiz.

**Architecture:** A single `SetupScreen` component reads UI strings and language state from `LanguageContext`, owns the selected `QuizMode` in local state, and calls an `onStart(mode)` prop when the user clicks Start. `App.tsx` holds the current screen (`'setup' | 'quiz'`) in state, renders `SetupScreen` for `'setup'`, and shows a placeholder for `'quiz'` (the quiz runner is the next branch). No routing library — plain `useState` is sufficient for two screens.

**Tech Stack:** React 18, TypeScript 5, Tailwind CSS 3, Vitest 2 + React Testing Library 16.

---

## Existing code this plan builds on

- `src/lib/LanguageContext.tsx` — exports `LanguageProvider`, `useLanguage()` (gives `{ language, setLanguage, ui, questions }`)
- `src/lib/i18n.ts` — exports `SUPPORTED_LANGUAGES: Language[]`, `LANGUAGE_LABELS: Record<Language, string>`
- `src/lib/scoring.ts` — exports `QuizMode = 'simples' | 'completo'`
- `src/locales/ui.pt.json` and `ui.en.json` — `setup.title`, `setup.languageLabel`, `setup.modeLabel`, `setup.modeSimple`, `setup.modeFull`, `setup.startButton`
- `src/App.tsx` — currently renders a static heading inside `LanguageProvider`; this plan replaces the heading with screen routing

---

## Files

- Create: `src/features/setup/SetupScreen.tsx`
- Modify: `src/App.tsx`
- Create: `tests/features/setup/SetupScreen.test.tsx`

---

### Task 1: Create branch

- [ ] **Step 1: Create feature branch**

```bash
git checkout main
git checkout -b feat/setup-screen
```

---

### Task 2: SetupScreen component — tests first (TDD)

**Files:**
- Create: `tests/features/setup/SetupScreen.test.tsx` (write first)
- Create: `src/features/setup/SetupScreen.tsx`

- [ ] **Step 1: Write failing tests**

Create `tests/features/setup/SetupScreen.test.tsx`:

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../../src/lib/LanguageContext';
import { SetupScreen } from '../../../src/features/setup/SetupScreen';
import type { QuizMode } from '../../../src/lib/scoring';

function renderSetup(onStart: (mode: QuizMode) => void = vi.fn()) {
  return render(
    <LanguageProvider>
      <SetupScreen onStart={onStart} />
    </LanguageProvider>,
  );
}

describe('SetupScreen', () => {
  it('renders the quiz title', () => {
    renderSetup();
    expect(
      screen.getByRole('heading', { name: /simulado de trânsito japonês/i }),
    ).toBeInTheDocument();
  });

  it('renders language selector with all supported languages', () => {
    renderSetup();
    expect(screen.getByLabelText(/idioma/i)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Português' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'English' })).toBeInTheDocument();
  });

  it('renders mode selector with both quiz modes', () => {
    renderSetup();
    expect(screen.getByLabelText(/modo de simulado/i)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /simulado simples/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /simulado completo/i })).toBeInTheDocument();
  });

  it('calls onStart with simples mode by default when Start is clicked', () => {
    const onStart = vi.fn();
    renderSetup(onStart);
    fireEvent.click(screen.getByRole('button', { name: /iniciar/i }));
    expect(onStart).toHaveBeenCalledWith('simples');
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('calls onStart with completo mode when mode is changed', () => {
    const onStart = vi.fn();
    renderSetup(onStart);
    fireEvent.change(screen.getByLabelText(/modo de simulado/i), {
      target: { value: 'completo' },
    });
    fireEvent.click(screen.getByRole('button', { name: /iniciar/i }));
    expect(onStart).toHaveBeenCalledWith('completo');
  });

  it('switches UI language when language selector changes', () => {
    renderSetup();
    fireEvent.change(screen.getByLabelText(/idioma/i), { target: { value: 'en' } });
    expect(
      screen.getByRole('heading', { name: /japanese traffic rules quiz/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run — expect failure**

```bash
npm run test -- tests/features/setup/SetupScreen.test.tsx
```

Expected: FAIL — `SetupScreen` module does not exist.

- [ ] **Step 3: Implement `src/features/setup/SetupScreen.tsx`**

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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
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
          onClick={() => onStart(mode)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg py-3 transition-colors"
        >
          {ui.setup.startButton}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm run test -- tests/features/setup/SetupScreen.test.tsx
```

Expected: **6 tests pass**.

- [ ] **Step 5: Commit**

```bash
git add src/features/setup/SetupScreen.tsx tests/features/setup/SetupScreen.test.tsx
git commit -m "feat: add SetupScreen component with language and mode selectors"
```

---

### Task 3: Wire SetupScreen into App.tsx

**Files:**
- Modify: `src/App.tsx`

No new tests — the component is already covered. App.tsx wiring is verified manually (dev server smoke test).

- [ ] **Step 1: Replace App.tsx**

```tsx
import { useState } from 'react';
import { LanguageProvider } from './lib/LanguageContext';
import { SetupScreen } from './features/setup/SetupScreen';
import type { QuizMode } from './lib/scoring';

type AppScreen = 'setup' | 'quiz';

function App() {
  const [screen, setScreen] = useState<AppScreen>('setup');
  const [quizMode, setQuizMode] = useState<QuizMode>('simples');

  function handleStart(mode: QuizMode) {
    setQuizMode(mode);
    setScreen('quiz');
  }

  return (
    <LanguageProvider>
      {screen === 'setup' && <SetupScreen onStart={handleStart} />}
      {screen === 'quiz' && (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <p className="text-gray-600">Quiz coming soon (mode: {quizMode})</p>
        </div>
      )}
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
- Setup card is centred on the page
- Language dropdown shows "Português" and "English"
- Mode dropdown shows both modes
- Switching language updates all labels immediately
- Clicking "Iniciar" transitions to the "Quiz coming soon" placeholder

Stop the dev server when done (`Ctrl+C`).

- [ ] **Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire SetupScreen into App with screen state management"
```

---

### Task 4: Full test suite + lint + build gate

- [ ] **Step 1: Run full test suite**

```bash
npm run test
```

Expected: all test files pass (scaffold + validateData + i18n + scoring + selectQuestions + SetupScreen).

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
git commit -m "chore: fix lint issues in setup screen"
```

---

### Task 5: Verify branch and push

- [ ] **Step 1: Confirm log**

```bash
git log --oneline
```

Expected (newest first):
```
<hash> feat: wire SetupScreen into App with screen state management
<hash> feat: add SetupScreen component with language and mode selectors
<hash> chore: fix prefer-const lint error in selectQuestions   ← or whatever the last main commit was
...
```

- [ ] **Step 2: Push**

```bash
git push -u origin feat/setup-screen
```
