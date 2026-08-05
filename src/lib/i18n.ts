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
