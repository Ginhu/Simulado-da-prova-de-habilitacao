import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { Question } from '../types/question';
import { type Language, type UiStrings, getQuestions, getUiStrings } from './i18n';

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
