import { useState } from 'react';
import { LanguageProvider, useLanguage } from './lib/LanguageContext';
import { SetupScreen } from './features/setup/SetupScreen';
import { QuizRunner } from './features/quiz/QuizRunner';
import { selectQuestions, shuffleArray } from './lib/selectQuestions';
import type { QuizMode } from './lib/scoring';
import type { Question } from './types/question';

type AppScreen = 'setup' | 'quiz' | 'results';

function AppContent() {
  const { questions } = useLanguage();
  const [screen, setScreen] = useState<AppScreen>('setup');
  const [quizMode, setQuizMode] = useState<QuizMode>('simples');
  const [selectedQuestions, setSelectedQuestions] = useState<Question[]>([]);

  function handleStart(mode: QuizMode) {
    const selected =
      mode === 'simples' ? selectQuestions(questions) : shuffleArray([...questions]);
    setSelectedQuestions(selected);
    setQuizMode(mode);
    setScreen('quiz');
  }

  function handleFinish(_answers: Map<number, boolean | null>) {
    setScreen('results');
  }

  return (
    <>
      {screen === 'setup' && <SetupScreen onStart={handleStart} />}
      {screen === 'quiz' && (
        <QuizRunner questions={selectedQuestions} mode={quizMode} onFinish={handleFinish} />
      )}
      {screen === 'results' && (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <p className="text-gray-600">Results coming soon (mode: {quizMode})</p>
        </div>
      )}
    </>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

export default App;
