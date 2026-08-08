import { useState } from 'react';
import { useLanguage } from '../../lib/LanguageContext';
import signImages from '../../assets/signs/index';

type Filter = 'all' | 'mapped' | 'unmapped';

function SignCard({ id, pergunta, respostaCorreta, paginaReferencia }: {
  id: number;
  pergunta: string;
  respostaCorreta: boolean;
  paginaReferencia: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = signImages[id];
  const hasMapped = Boolean(src) && !failed;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white shadow-sm flex flex-col gap-4 p-6">
      <div className="flex items-center justify-between text-xs text-gray-400 font-mono">
        <span>ID {id} · p. {paginaReferencia}</span>
        <span
          className={`px-2 py-0.5 rounded-full font-semibold ${
            hasMapped ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-600'
          }`}
        >
          {hasMapped ? 'mapped' : 'placeholder'}
        </span>
      </div>

      <div className="flex items-center justify-center min-h-32 bg-gray-50 rounded-xl">
        {src && !failed ? (
          <img
            src={src}
            alt=""
            onError={() => setFailed(true)}
            className="max-h-32 max-w-full object-contain"
          />
        ) : (
          <span className="text-5xl" aria-hidden="true">🚦</span>
        )}
      </div>

      <p className="text-base text-gray-800 leading-relaxed">{pergunta}</p>

      <div className="flex gap-3">
        <span className="flex-1 text-center rounded-lg border-2 border-gray-200 py-2 text-sm font-semibold text-gray-400">
          Verdadeiro
        </span>
        <span className="flex-1 text-center rounded-lg border-2 border-gray-200 py-2 text-sm font-semibold text-gray-400">
          Falso
        </span>
      </div>

      <div className="text-xs font-semibold text-center">
        Resposta correta:{' '}
        <span className={respostaCorreta ? 'text-green-600' : 'text-red-600'}>
          {respostaCorreta ? 'Verdadeiro' : 'Falso'}
        </span>
      </div>
    </div>
  );
}

export function SignPreview() {
  const { questions } = useLanguage();
  const [filter, setFilter] = useState('');
  const [show, setShow] = useState<Filter>('all');

  const signQuestions = questions.filter((q) => q.categoria === 'sign');
  const mapped = signQuestions.filter((q) => Boolean(signImages[q.id]));

  const afterStatus = show === 'mapped'
    ? signQuestions.filter((q) => Boolean(signImages[q.id]))
    : show === 'unmapped'
    ? signQuestions.filter((q) => !signImages[q.id])
    : signQuestions;

  const filtered = filter.trim()
    ? afterStatus.filter(
        (q) =>
          String(q.id).includes(filter.trim()) ||
          q.pergunta.toLowerCase().includes(filter.trim().toLowerCase()),
      )
    : afterStatus;

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-gray-800">Sign Image Preview</h1>
          <p className="text-sm text-gray-500">
            {mapped.length}/{signQuestions.length} questions have images mapped.
            Showing {filtered.length}.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="search"
            placeholder="Filter by ID or question text…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex rounded-lg border border-gray-300 overflow-hidden text-sm font-medium">
            {(['all', 'mapped', 'unmapped'] as Filter[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setShow(opt)}
                className={`px-4 py-2 capitalize ${
                  show === opt
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {filtered.map((q) => (
            <SignCard
              key={q.id}
              id={q.id}
              pergunta={q.pergunta}
              respostaCorreta={q.respostaCorreta}
              paginaReferencia={q.paginaReferencia}
            />
          ))}
        </div>
      </div>
    </main>
  );
}
