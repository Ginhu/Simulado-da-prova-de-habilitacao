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
