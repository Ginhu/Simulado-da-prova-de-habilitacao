import { useState, useEffect } from 'react';
import { useLanguage } from '../../lib/LanguageContext';
import { SUPPORTED_LANGUAGES, LANGUAGE_LABELS, getUiStrings } from '../../lib/i18n';
import type { Language } from '../../lib/i18n';
import type { QuizMode } from '../../lib/scoring';

const disclaimerPt = getUiStrings('pt').disclaimer;
const disclaimerEn = getUiStrings('en').disclaimer;

interface SetupScreenProps {
  onStart: (mode: QuizMode) => void;
}

export function SetupScreen({ onStart }: SetupScreenProps) {
  const { ui, language, setLanguage, questions } = useLanguage();
  const [mode, setMode] = useState<QuizMode>('simples');
  const [disclaimerOpen, setDisclaimerOpen] = useState(true);

  // Reset mode when language changes — chapter names are localized
  useEffect(() => {
    setMode('simples');
  }, [language]);

  const geralChapters = [...new Set(
    questions.filter((q) => q.categoria === 'geral').map((q) => q.capitulo),
  )];
  const signChapters = [...new Set(
    questions.filter((q) => q.categoria === 'sign').map((q) => q.capitulo),
  )];
  const countByChapter = questions.reduce<Record<string, number>>((acc, q) => {
    acc[q.capitulo] = (acc[q.capitulo] || 0) + 1;
    return acc;
  }, {});
  const signTotal = questions.filter((q) => q.categoria === 'sign').length;

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      {disclaimerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="disclaimer-title"
          onClick={() => setDisclaimerOpen(false)}
        >
          <div
            className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() => setDisclaimerOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
            <h2 id="disclaimer-title" className="text-lg font-bold text-gray-800 pr-6">
              {disclaimerPt.title} / {disclaimerEn.title}
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">{disclaimerPt.body}</p>
            <hr className="border-gray-200" />
            <p className="text-sm text-gray-600 leading-relaxed">{disclaimerEn.body}</p>
            <button
              type="button"
              onClick={() => setDisclaimerOpen(false)}
              className="self-end bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg px-5 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              {disclaimerPt.close} / {disclaimerEn.close}
            </button>
          </div>
        </div>
      )}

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
            <optgroup label={ui.setup.modeGroupQuizzes}>
              <option value="simples">{ui.setup.modeSimple}</option>
              <option value="completo">{ui.setup.modeFull}</option>
            </optgroup>
            <optgroup label={ui.setup.modeGroupChapters}>
              {geralChapters.map((ch) => (
                <option key={ch} value={`chapter:${ch}`}>
                  {ch} ({countByChapter[ch]})
                </option>
              ))}
            </optgroup>
            <optgroup label={ui.setup.modeGroupSigns}>
              <option value="signs:all">
                {ui.setup.modeAllSigns} ({signTotal})
              </option>
              {signChapters.map((ch) => (
                <option key={ch} value={`signs:${ch}`}>
                  {ch} ({countByChapter[ch]})
                </option>
              ))}
            </optgroup>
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
