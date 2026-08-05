import { useState } from 'react';
import { LanguageProvider } from './lib/LanguageContext';
import { SetupScreen } from './features/setup/SetupScreen';
import type { QuizMode } from './lib/scoring';

type AppScreen = 'setup' | 'quiz';

function App() {
  const [screen, setScreen] = useState<AppScreen>('setup');
  const [quizMode, setQuizMode] = useState<QuizMode>('simples');

  function handleStart(mode: QuizMode) {
    setQuizMode(mode);
    setScreen('quiz');
  }

  return (
    <LanguageProvider>
      {screen === 'setup' && <SetupScreen onStart={handleStart} />}
      {screen === 'quiz' && (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <p className="text-gray-600">Quiz coming soon (mode: {quizMode})</p>
        </div>
      )}
    </LanguageProvider>
  );
}

export default App;
