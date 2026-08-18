export type DifficultyLevel = 'Facil' | 'Medio' | 'Dificil';
export type QuestionType = 'Padrao' | 'Pegadinha';

export interface GeralQuestion {
  id: number;
  categoria: 'geral';
  capitulo: string;
  paginaReferencia: string;
  pergunta: string;
  respostaCorreta: boolean;
  nivelDificuldade: DifficultyLevel;
  tipo: QuestionType;
}

export interface SignQuestion {
  id: number;
  categoria: 'sign';
  capitulo: string;
  paginaReferencia: string;
  pergunta: string;
  imageUrl: string;
  alternativas: string[];
  respostaCorretaIndex: number;
  nivelDificuldade: DifficultyLevel;
  tipo: QuestionType;
}

export type Question = GeralQuestion | SignQuestion;
