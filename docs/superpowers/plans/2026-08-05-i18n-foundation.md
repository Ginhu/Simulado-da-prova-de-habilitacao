# i18n Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the language infrastructure — locale JSON files, pure i18n helpers, and a React context — so any component can call `useLanguage()` to get the current language, its UI strings, and its question bank.

**Architecture:** Pure logic lives in `src/lib/i18n.ts` (no React): `Language` type, static question/locale maps, and getter functions. React integration is in `src/lib/LanguageContext.tsx`: a context + provider + `useLanguage` hook. `App.tsx` wraps its children in `<LanguageProvider>`. Only PT and EN are supported now; TL is wired by adding its files and extending the `Language` type in a future branch.

**Tech Stack:** React 18 context API, TypeScript 5, Vitest 2.

---

## Files

- Create: `src/locales/ui.pt.json`
- Create: `src/locales/ui.en.json`
- Create: `src/lib/i18n.ts`
- Create: `src/lib/LanguageContext.tsx`
- Modify: `src/App.tsx`
- Create: `tests/lib/i18n.test.ts`

---

### Task 1: Create branch

- [ ] **Step 1: Create feature branch from main**

```bash
git checkout main
git checkout -b feat/i18n-foundation
```

Expected: now on branch `feat/i18n-foundation`.

---

### Task 2: UI locale files

**Files:**
- Create: `src/locales/ui.pt.json`
- Create: `src/locales/ui.en.json`

These files contain all user-visible interface strings (never question text — that lives in `src/data/`). One string per leaf key. Template variables use `{placeholder}` syntax (e.g., `{current}`, `{total}`, `{count}`).

- [ ] **Step 1: Create `src/locales/ui.pt.json`**

```json
{
  "setup": {
    "title": "Simulado de Trânsito Japonês",
    "languageLabel": "Idioma",
    "modeLabel": "Modo de simulado",
    "modeSimple": "Simulado Simples (95 perguntas)",
    "modeFull": "Simulado Completo (todas as perguntas)",
    "startButton": "Iniciar"
  },
  "quiz": {
    "progress": "Pergunta {current} de {total}",
    "trueButton": "Verdadeiro",
    "falseButton": "Falso",
    "prevButton": "Anterior",
    "nextButton": "Próximo",
    "finishButton": "Finalizar",
    "unansweredWarning": "{count} pergunta(s) sem resposta. Finalizar mesmo assim?"
  },
  "results": {
    "scoreLabel": "Resultado: {score}/{total}",
    "passLabel": "Aprovado!",
    "failLabel": "Reprovado",
    "passThresholdSimple": "Aprovação: mínimo 90 acertos em 95 perguntas",
    "passThresholdFull": "Referência: ~94,7% de acertos (equivalente à prova de 95 perguntas)",
    "wrongAnswersHeading": "Perguntas erradas",
    "pageRef": "Página",
    "yourAnswer": "Sua resposta",
    "correctAnswer": "Resposta correta",
    "answerTrue": "Verdadeiro",
    "answerFalse": "Falso",
    "retryButton": "Refazer simulado",
    "newQuizButton": "Novo simulado"
  }
}
```

- [ ] **Step 2: Create `src/locales/ui.en.json`**

```json
{
  "setup": {
    "title": "Japanese Traffic Rules Quiz",
    "languageLabel": "Language",
    "modeLabel": "Quiz mode",
    "modeSimple": "Simple Quiz (95 questions)",
    "modeFull": "Full Quiz (all questions)",
    "startButton": "Start"
  },
  "quiz": {
    "progress": "Question {current} of {total}",
    "trueButton": "True",
    "falseButton": "False",
    "prevButton": "Previous",
    "nextButton": "Next",
    "finishButton": "Finish",
    "unansweredWarning": "{count} unanswered question(s). Finish anyway?"
  },
  "results": {
    "scoreLabel": "Score: {score}/{total}",
    "passLabel": "Passed!",
    "failLabel": "Failed",
    "passThresholdSimple": "Passing: minimum 90 correct out of 95 questions",
    "passThresholdFull": "Reference: ~94.7% correct (equivalent to the 95-question exam)",
    "wrongAnswersHeading": "Wrong answers",
    "pageRef": "Page",
    "yourAnswer": "Your answer",
    "correctAnswer": "Correct answer",
    "answerTrue": "True",
    "answerFalse": "False",
    "retryButton": "Redo quiz",
    "newQuizButton": "New quiz"
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/locales/ui.pt.json src/locales/ui.en.json
git commit -m "feat: add PT and EN UI locale files"
```

---

### Task 3: i18n helpers + tests (TDD)

**Files:**
- Create: `tests/lib/i18n.test.ts` (write first)
- Create: `src/lib/i18n.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/lib/i18n.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import uiPt from '../../src/locales/ui.pt.json';
import uiEn from '../../src/locales/ui.en.json';
import {
  SUPPORTED_LANGUAGES,
  LANGUAGE_LABELS,
  getQuestions,
  getUiStrings,
} from '../../src/lib/i18n';

describe('i18n helpers', () => {
  it('SUPPORTED_LANGUAGES contains pt and en', () => {
    expect(SUPPORTED_LANGUAGES).toContain('pt');
    expect(SUPPORTED_LANGUAGES).toContain('en');
  });

  it('LANGUAGE_LABELS has a display name for each supported language', () => {
    SUPPORTED_LANGUAGES.forEach((lang) => {
      expect(typeof LANGUAGE_LABELS[lang]).toBe('string');
      expect(LANGUAGE_LABELS[lang].length).toBeGreaterThan(0);
    });
  });

  it('getQuestions returns 583 questions for pt', () => {
    expect(getQuestions('pt')).toHaveLength(583);
  });

  it('getQuestions returns 583 questions for en', () => {
    expect(getQuestions('en')).toHaveLength(583);
  });

  it('getUiStrings returns the pt locale object', () => {
    expect(getUiStrings('pt')).toBe(uiPt);
  });

  it('getUiStrings returns the en locale object', () => {
    expect(getUiStrings('en')).toBe(uiEn);
  });

  it('PT and EN locale files have identical nested key structure', () => {
    const getAllKeys = (obj: Record<string, unknown>, prefix = ''): string[] =>
      Object.entries(obj).flatMap(([k, v]) =>
        typeof v === 'object' && v !== null
          ? getAllKeys(v as Record<string, unknown>, `${prefix}${k}.`)
          : [`${prefix}${k}`],
      );
    const ptKeys = getAllKeys(uiPt as Record<string, unknown>).sort();
    const enKeys = getAllKeys(uiEn as Record<string, unknown>).sort();
    expect(enKeys).toEqual(ptKeys);
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
npm run test -- tests/lib/i18n.test.ts
```

Expected: FAIL — `i18n.ts` doesn't exist yet.

- [ ] **Step 3: Create `src/lib/i18n.ts`**

```typescript
import type { Question } from '../types/question';
import questionsPt from '../data/questions.pt.json';
import questionsEn from '../data/questions.en.json';
import uiPt from '../locales/ui.pt.json';
import uiEn from '../locales/ui.en.json';

export type Language = 'pt' | 'en';

export type UiStrings = typeof uiPt;

export const SUPPORTED_LANGUAGES: Language[] = ['pt', 'en'];

export const LANGUAGE_LABELS: Record<Language, string> = {
  pt: 'Português',
  en: 'English',
};

const QUESTIONS: Record<Language, Question[]> = {
  pt: questionsPt as Question[],
  en: questionsEn as Question[],
};

const UI: Record<Language, UiStrings> = {
  pt: uiPt,
  en: uiEn,
};

export function getQuestions(lang: Language): Question[] {
  return QUESTIONS[lang];
}

export function getUiStrings(lang: Language): UiStrings {
  return UI[lang];
}
```

- [ ] **Step 4: Run tests — expect all pass**

```bash
npm run test -- tests/lib/i18n.test.ts
```

Expected: **7 tests pass**.

- [ ] **Step 5: Commit**

```bash
git add src/lib/i18n.ts tests/lib/i18n.test.ts
git commit -m "feat: add i18n helpers (Language type, getQuestions, getUiStrings)"
```

---

### Task 4: Language React context

**Files:**
- Create: `src/lib/LanguageContext.tsx`

No test for the context itself (it is a React integration layer; pure logic is tested in `i18n.ts`). It will be exercised by the setup screen in the next branch.

- [ ] **Step 1: Create `src/lib/LanguageContext.tsx`**

```typescript
import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { Question } from '../types/question';
import {
  type Language,
  type UiStrings,
  getQuestions,
  getUiStrings,
} from './i18n';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  ui: UiStrings;
  questions: Question[];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('pt');

  function setLanguage(lang: Language) {
    setLanguageState(lang);
  }

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        ui: getUiStrings(language),
        questions: getQuestions(language),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/LanguageContext.tsx
git commit -m "feat: add LanguageProvider context and useLanguage hook"
```

---

### Task 5: Wire LanguageProvider into App.tsx

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Update `src/App.tsx`**

Replace the entire file with:

```typescript
import { LanguageProvider } from './lib/LanguageContext';

function App() {
  return (
    <LanguageProvider>
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <h1 className="text-2xl font-bold text-gray-800">Simulado de Trânsito Japonês</h1>
      </div>
    </LanguageProvider>
  );
}

export default App;
```

- [ ] **Step 2: Run the full test suite**

```bash
npm run test
```

Expected: **all tests pass** (scaffold + validateData + i18n — at minimum 12 tests).

- [ ] **Step 3: Run lint**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 4: Run build**

```bash
npm run build
```

Expected: build succeeds.

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wrap App in LanguageProvider"
```

---

### Task 6: Verify branch state

- [ ] **Step 1: Confirm git log**

```bash
git log --oneline
```

Expected (newest first):
```
<hash> feat: wrap App in LanguageProvider
<hash> feat: add LanguageProvider context and useLanguage hook
<hash> feat: add i18n helpers (Language type, getQuestions, getUiStrings)
<hash> feat: add PT and EN UI locale files
<hash> chore: merge feat/data-model-and-seed into main
...
```

- [ ] **Step 2: Push to GitHub**

```bash
git push -u origin feat/i18n-foundation
```

Branch is ready for review/merge.
