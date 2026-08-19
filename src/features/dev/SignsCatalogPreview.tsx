import { useState, useMemo, type ChangeEvent } from 'react';
import signsData from '../../../signs_questions.json';

type SignEntry = (typeof signsData.signs_entries)[number];

const localImages = import.meta.glob('../../assets/signs/*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function resolveRef(ref: string | null): string | null {
  if (!ref) return null;
  if (ref.startsWith('http')) return ref;
  const basename = ref.split('/').pop() ?? '';
  const key = Object.keys(localImages).find((k) => k.endsWith('/' + basename));
  return key ? localImages[key] : null;
}

const entries = signsData.signs_entries;
const allIds = entries.map((e) => e.id);
const minId = Math.min(...allIds);
const maxId = Math.max(...allIds);

function SignCard({ entry }: { entry: SignEntry }) {
  const [failed, setFailed] = useState(false);
  const ref = entry.reference;
  const isLocal = ref !== null && !ref.startsWith('http');
  const src = resolveRef(ref);

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-3 flex flex-col gap-2">
      <p className="text-xs text-gray-700 leading-snug">
        <span className="font-mono text-gray-400 mr-1">#{entry.id}</span>
        {entry.meaning_por ?? '—'}
      </p>
      <div className="flex items-center justify-center bg-gray-50 rounded-lg min-h-[110px]">
        {src && !failed ? (
          <img
            src={src}
            alt={entry.meaning_por ?? ''}
            onError={() => setFailed(true)}
            className="max-h-[110px] max-w-full object-contain"
          />
        ) : (
          <span
            className="text-xs text-amber-600 font-mono text-center px-2 break-all"
            title={ref ?? undefined}
          >
            {ref === null ? 'no image' : isLocal ? ref.split('/').pop() : 'load failed'}
          </span>
        )}
      </div>
    </div>
  );
}

export function SignsCatalogPreview() {
  const [fromInput, setFromInput] = useState(minId);
  const [toInput, setToInput] = useState(maxId);
  const [range, setRange] = useState<[number, number]>([minId, maxId]);

  const filtered = useMemo(
    () => entries.filter((e) => e.id >= range[0] && e.id <= range[1]),
    [range],
  );

  function applyRange() {
    const lo = Math.min(fromInput, toInput);
    const hi = Math.max(fromInput, toInput);
    setRange([lo, hi]);
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Signs Catalog Preview</h1>
          <p className="text-sm text-gray-500 mt-1">
            Source: <code className="font-mono">signs_questions.json</code>
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm text-gray-600">
            From id
            <input
              type="number"
              value={fromInput}
              min={minId}
              max={maxId}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setFromInput(Number(e.target.value))}
              className="w-24 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-gray-600">
            To id
            <input
              type="number"
              value={toInput}
              min={minId}
              max={maxId}
              onChange={(e) => setToInput(Number(e.target.value))}
              className="w-24 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>
          <button
            type="button"
            onClick={applyRange}
            className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Apply
          </button>
          <span className="text-sm text-gray-500 self-end pb-2">{filtered.length} signs</span>
        </div>

        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}
        >
          {filtered.map((entry) => (
            <SignCard key={entry.id} entry={entry} />
          ))}
        </div>
      </div>
    </main>
  );
}
