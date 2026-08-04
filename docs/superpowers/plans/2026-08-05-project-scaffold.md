# Project Scaffold Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bootstrap the Vite + React + TypeScript + Tailwind CSS + ESLint/Prettier + Vitest project scaffold with the correct folder structure, all npm scripts defined, and `npm run lint` + `npm run test` passing clean.

**Architecture:** Pure static frontend — no backend, no server-side logic. All tooling runs locally via npm scripts. Empty feature folders match the target structure from CLAUDE.md; logic and UI are filled in subsequent branches. Vitest is embedded inside the Vite config to avoid a separate jest config file.

**Tech Stack:** Vite 5, React 18, TypeScript 5, Tailwind CSS 3, ESLint 9 (flat config), Prettier 3, Vitest 2, @testing-library/react 16, jsdom.

---

### Task 1: Git init + branch + .gitignore

**Files:**
- Create: `.gitignore`

- [ ] **Step 1: Initialize git and create branch**

```bash
git init
git checkout -b chore/project-scaffold
```

- [ ] **Step 2: Create .gitignore**

Create `.gitignore` at project root:

```
node_modules/
dist/
.env
.env.local
*.local
.DS_Store
```

- [ ] **Step 3: Stage existing files + .gitignore**

```bash
git add .gitignore CLAUDE.md checklist_placas_para_imagens.csv mock_test_regras_transito.json
git commit -m "chore: initial commit with CLAUDE.md and source data"
```

Expected: commit succeeds, branch `chore/project-scaffold` exists.

---

### Task 2: package.json

**Files:**
- Create: `package.json`

- [ ] **Step 1: Write package.json**

Create `package.json` at project root:

```json
{
  "name": "mock-test",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "eslint .",
    "format": "prettier --write .",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@eslint/js": "^9.8.0",
    "@testing-library/jest-dom": "^6.4.8",
    "@testing-library/react": "^16.0.0",
    "@testing-library/user-event": "^14.5.2",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.20",
    "eslint": "^9.8.0",
    "eslint-plugin-react-hooks": "^5.1.0",
    "eslint-plugin-react-refresh": "^0.4.9",
    "globals": "^15.9.0",
    "jsdom": "^25.0.0",
    "postcss": "^8.4.40",
    "prettier": "^3.3.3",
    "tailwindcss": "^3.4.7",
    "typescript": "^5.5.3",
    "typescript-eslint": "^8.0.0",
    "vite": "^5.4.0",
    "vitest": "^2.0.5"
  }
}
```

- [ ] **Step 2: Install dependencies**

```bash
npm install
```

Expected: `node_modules/` created, `package-lock.json` created, no errors.

---

### Task 3: TypeScript config

**Files:**
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `tsconfig.node.json`

- [ ] **Step 1: Create tsconfig.json (root — references only)**

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

- [ ] **Step 2: Create tsconfig.app.json (source + tests)**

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
    "types": ["vitest/globals"]
  },
  "include": ["src", "tests"]
}
```

- [ ] **Step 3: Create tsconfig.node.json (vite config file)**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["vite.config.ts"]
}
```

---

### Task 4: Vite config

**Files:**
- Create: `vite.config.ts`

- [ ] **Step 1: Create vite.config.ts**

```typescript
/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
  },
});
```

---

### Task 5: Tailwind CSS + PostCSS config

**Files:**
- Create: `tailwind.config.ts`
- Create: `postcss.config.js`

- [ ] **Step 1: Create tailwind.config.ts**

```typescript
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
} satisfies Config;
```

- [ ] **Step 2: Create postcss.config.js**

```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

---

### Task 6: ESLint config

**Files:**
- Create: `eslint.config.js`

- [ ] **Step 1: Create eslint.config.js**

```javascript
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
);
```

---

### Task 7: Prettier config

**Files:**
- Create: `.prettierrc`
- Create: `.prettierignore`

- [ ] **Step 1: Create .prettierrc**

```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "all",
  "printWidth": 100
}
```

- [ ] **Step 2: Create .prettierignore**

```
dist/
node_modules/
*.json
```

> Note: JSON files are excluded from Prettier to avoid mangling the large `mock_test_regras_transito.json` source file.

---

### Task 8: HTML entry + React source files

**Files:**
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/index.css`
- Create: `src/vite-env.d.ts`

- [ ] **Step 1: Create index.html**

```html
<!doctype html>
<html lang="pt">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Simulado de Trânsito Japonês</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: Create src/vite-env.d.ts**

```typescript
/// <reference types="vite/client" />
```

- [ ] **Step 3: Create src/index.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 4: Create src/App.tsx**

```tsx
function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <h1 className="text-2xl font-bold text-gray-800">Simulado de Trânsito Japonês</h1>
    </div>
  );
}

export default App;
```

- [ ] **Step 5: Create src/main.tsx**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

---

### Task 9: Vitest test setup + scaffold test

**Files:**
- Create: `tests/setup.ts`
- Create: `tests/lib/scaffold.test.ts`

- [ ] **Step 1: Create tests/setup.ts**

```typescript
import '@testing-library/jest-dom';
```

- [ ] **Step 2: Create tests/lib/scaffold.test.ts**

```typescript
import { describe, it, expect } from 'vitest';

describe('scaffold', () => {
  it('vitest is configured correctly', () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 3: Run test to confirm setup works**

```bash
npm run test
```

Expected: `1 passed`, no failures.

---

### Task 10: Folder structure

**Files:**
- Create: `src/components/.gitkeep`
- Create: `src/features/setup/.gitkeep`
- Create: `src/features/quiz/.gitkeep`
- Create: `src/features/results/.gitkeep`
- Create: `src/data/.gitkeep`
- Create: `src/locales/.gitkeep`
- Create: `src/lib/.gitkeep`
- Create: `src/types/.gitkeep`
- Create: `src/assets/signs/.gitkeep`
- Create: `tests/lib/.gitkeep` (already has scaffold.test.ts — no .gitkeep needed here)

- [ ] **Step 1: Create empty directories with .gitkeep**

```bash
mkdir -p src/components src/features/setup src/features/quiz src/features/results src/data src/locales src/lib src/types src/assets/signs
touch src/components/.gitkeep src/features/setup/.gitkeep src/features/quiz/.gitkeep src/features/results/.gitkeep src/data/.gitkeep src/locales/.gitkeep src/lib/.gitkeep src/types/.gitkeep src/assets/signs/.gitkeep
```

---

### Task 11: Verify + final commit

- [ ] **Step 1: Run lint**

```bash
npm run lint
```

Expected: no errors, no warnings (or only `react-refresh` warnings from App.tsx which are acceptable).

- [ ] **Step 2: Run tests**

```bash
npm run test
```

Expected: `1 passed`.

- [ ] **Step 3: Run build**

```bash
npm run build
```

Expected: build succeeds, `dist/` created.

- [ ] **Step 4: Commit all scaffold files**

```bash
git add -A
git commit -m "chore: project scaffold — Vite + React + TS + Tailwind + ESLint + Prettier + Vitest"
```

Expected: commit succeeds on branch `chore/project-scaffold`.
