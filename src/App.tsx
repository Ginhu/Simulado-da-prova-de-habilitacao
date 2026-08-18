import { useState } from 'react';
import { LanguageProvider, useLanguage } from './lib/LanguageContext';
import { SetupScreen } from './features/setup/SetupScreen';
import { QuizRunner } from './features/quiz/QuizRunner';
import { ResultsModal } from './features/results/ResultsModal';
import { SignPreview } from './features/dev/SignPreview';
import { SignsCatalogPreview } from './features/dev/SignsCatalogPreview';
import { selectQuestions, shuffleArray } from './lib/selectQuestions';
import { calculateResult } from './lib/scoring';
import type { QuizMode, QuizResult, UserAnswer } from './lib/scoring';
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

  function handleFinish(answers: Map<number, UserAnswer>) {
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
  const params = new URLSearchParams(window.location.search);
  const isCatalog = params.get('preview') === 'signs';
  const isPreview = !isCatalog && params.has('preview');
  return (
    <LanguageProvider>
      {isCatalog ? <SignsCatalogPreview /> : isPreview ? <SignPreview /> : <AppContent />}
    </LanguageProvider>
  );
}

export default App;
