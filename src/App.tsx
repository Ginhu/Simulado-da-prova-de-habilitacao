import { LanguageProvider } from './lib/LanguageContext';

function App() {
  return (
    <LanguageProvider>
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <h1 className="text-2xl font-bold text-gray-800">Simulado de Trânsito Japonês</h1>
      </div>
    </LanguageProvider>
  );
}

export default App;
