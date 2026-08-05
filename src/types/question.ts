export type DifficultyLevel = 'Facil' | 'Medio' | 'Dificil';
export type QuestionType = 'Padrao' | 'Pegadinha';
export type QuestionCategory = 'geral' | 'sign';

export interface Question {
  id: number;
  capitulo: string;
  paginaReferencia: string;
  pergunta: string;
  respostaCorreta: boolean;
  nivelDificuldade: DifficultyLevel;
  tipo: QuestionType;
  categoria: QuestionCategory;
}
