import { useState } from 'react';
import { useLanguage } from '../../lib/LanguageContext';
import signImages from '../../assets/signs/index';

function SignCard({ id, pergunta }: { id: number; pergunta: string }) {
  const [failed, setFailed] = useState(false);
  const src = signImages[id];
  const hasMapped = Boolean(src);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 flex flex-col gap-2 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-bold text-gray-500">ID {id}</span>
        <span
          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
            hasMapped ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
          }`}
        >
          {hasMapped ? 'mapped' : 'placeholder'}
        </span>
      </div>

      <div className="flex items-center justify-center h-24 bg-gray-50 rounded-lg">
        {hasMapped && !failed ? (
          <img
            src={src}
            alt=""
            onError={() => setFailed(true)}
            className="max-h-20 max-w-full object-contain"
          />
        ) : (
          <span className="text-3xl" aria-hidden="true">🚦</span>
        )}
      </div>

      <p className="text-xs text-gray-600 leading-snug line-clamp-3">{pergunta}</p>
    </div>
  );
}

export function SignPreview() {
  const { questions } = useLanguage();
  const [filter, setFilter] = useState('');

  const signQuestions = questions.filter((q) => q.categoria === 'sign');
  const mapped = signQuestions.filter((q) => Boolean(signImages[q.id]));

  const filtered = filter.trim()
    ? signQuestions.filter(
        (q) =>
          String(q.id).includes(filter.trim()) ||
          q.pergunta.toLowerCase().includes(filter.trim().toLowerCase()),
      )
    : signQuestions;

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-gray-800">Sign Image Preview</h1>
          <p className="text-sm text-gray-500">
            {mapped.length}/{signQuestions.length} questions have images mapped.
            Showing {filtered.length} of {signQuestions.length}.
          </p>
        </div>

        <input
          type="search"
          placeholder="Filter by ID or question text…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full max-w-sm rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((q) => (
            <SignCard key={q.id} id={q.id} pergunta={q.pergunta} />
          ))}
        </div>
      </div>
    </main>
  );
}
