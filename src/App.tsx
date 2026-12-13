import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Loader2, RefreshCw, RotateCcw, Send, Users } from 'lucide-react';
import { supabase } from '@/supabase';
import { NAMES, QUESTIONS, type PersonName, type Question } from '@/questions';

type Phase = 'quiz' | 'done';

interface VoteCounts {
  [questionId: number]: Record<PersonName, number>;
}

function emptyCounts(): Record<PersonName, number> {
  return { nika: 0, maria: 0, tai: 0, zika: 0, azbe: 0, luka: 0 };
}

async function fetchCounts(): Promise<VoteCounts> {
  const { data, error } = await supabase
    .from('votes')
    .select('question_id, name');

  const counts: VoteCounts = {};
  for (const q of QUESTIONS) counts[q.id] = emptyCounts();

  if (error) throw error;

  for (const row of data ?? []) {
    const q = counts[row.question_id as number];
    const n = row.name as PersonName;
    if (q && n in q) q[n] += 1;
  }
  return counts;
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('quiz');
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, PersonName>>({});
  const [counts, setCounts] = useState<VoteCounts | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCounts = useCallback(async () => {
    try {
      setError(null);
      setCounts(await fetchCounts());
    } catch {
      setError('Could not load results right now. Please try again.');
    }
  }, []);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  const question = QUESTIONS[current];
  const selected = answers[question.id];

  const choose = (name: PersonName) => {
    setError(null);
    setAnswers((prev) => ({ ...prev, [question.id]: name }));
  };

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const rows = QUESTIONS.map((q) => ({
        question_id: q.id,
        name: answers[q.id],
      }));
      const { error: insertError } = await supabase.from('votes').insert(rows);
      if (insertError) throw insertError;
      await loadCounts();
      setPhase('done');
    } catch {
      setError('Your answers could not be saved. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const restart = () => {
    setAnswers({});
    setCurrent(0);
    setPhase('quiz');
  };

  const totalVotes = counts
    ? Object.values(counts).reduce(
        (sum, qc) =>
          sum +
          (Object.values(qc) as number[]).reduce((a, b) => a + b, 0),
        0
      )
    : 0;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
        <header className="mb-10 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-neutral-800 px-4 py-1.5 text-xs font-medium tracking-wide text-neutral-300">
            <Users className="h-3.5 w-3.5" />
            {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'} so far
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Who Is Most Likely?
          </h1>
          <p className="mt-3 text-neutral-400">
            {phase === 'quiz'
              ? 'Answer each question by picking one person, then submit.'
              : 'Here is what everyone has answered so far.'}
          </p>
        </header>

        {error && (
          <div className="mb-6 flex items-start gap-2 rounded-xl border border-red-900 bg-red-950/60 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {phase === 'quiz' && counts && (
          <section className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <span className="text-sm font-medium text-neutral-400">
                Question {current + 1} of {QUESTIONS.length}
              </span>
              <div className="flex gap-1.5">
                {QUESTIONS.map((q, i) => (
                  <span
                    key={q.id}
                    className={`h-1.5 w-6 rounded-full transition-colors ${
                      i < current
                        ? 'bg-emerald-500'
                        : i === current
                          ? 'bg-neutral-100'
                          : 'bg-neutral-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <h2 className="mb-6 text-xl font-semibold leading-snug">
              {question.text}
            </h2>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {NAMES.map((name) => {
                const active = selected === name;
                return (
                  <button
                    key={name}
                    onClick={() => choose(name)}
                    className={`rounded-xl border px-4 py-3.5 text-base font-semibold capitalize transition-all duration-150 active:scale-95 ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300 shadow-[0_0_0_1px] shadow-emerald-500'
                        : 'border-neutral-700 bg-neutral-800/60 text-neutral-200 hover:border-neutral-500 hover:bg-neutral-800'
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex items-center justify-between">
              <button
                onClick={() => setCurrent((c) => Math.max(0, c - 1))}
                disabled={current === 0 || submitting}
                className="rounded-lg px-4 py-2.5 text-sm font-medium text-neutral-400 transition-colors hover:text-neutral-200 disabled:pointer-events-none disabled:opacity-40"
              >
                Back
              </button>

              {current < QUESTIONS.length - 1 ? (
                <button
                  onClick={() => setCurrent((c) => c + 1)}
                  disabled={!selected || submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-neutral-950 transition-all hover:bg-emerald-400 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
                >
                  Next
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={submit}
                  disabled={!selected || submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-neutral-950 transition-all hover:bg-emerald-400 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit answers
                    </>
                  )}
                </button>
              )}
            </div>
          </section>
        )}

        {phase === 'quiz' && !counts && !error && (
          <div className="flex items-center justify-center gap-2 py-16 text-neutral-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading...
          </div>
        )}

        {phase === 'done' && counts && (
          <section className="space-y-6">
            {QUESTIONS.map((q) => {
              const qc = counts[q.id] ?? emptyCounts();
              const max = Math.max(1, ...Object.values(qc));
              const yourPick = answers[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-xl"
                >
                  <h2 className="mb-1 text-lg font-semibold leading-snug">
                    {q.text}
                  </h2>
                  {yourPick && (
                    <p className="mb-5 text-sm text-neutral-400">
                      You picked{' '}
                      <span className="font-semibold text-emerald-400">
                        {yourPick}
                      </span>
                    </p>
                  )}
                  <div className="space-y-2.5">
                    {NAMES.map((name) => {
                      const v = qc[name];
                      const pct = Math.round((v / max) * 100);
                      const isTop = v === max && v > 0;
                      return (
                        <div key={name} className="relative">
                          <div
                            className={`h-10 rounded-lg transition-all duration-700 ${
                              isTop
                                ? 'bg-emerald-500/30'
                                : 'bg-neutral-800'
                            }`}
                            style={{ width: `${Math.max(pct, 6)}%` }}
                          />
                          <div className="absolute inset-0 flex items-center justify-between px-4">
                            <span className="text-sm font-semibold capitalize">
                              {name}
                            </span>
                            <span className="text-sm text-neutral-300">
                              {v} {v === 1 ? 'vote' : 'votes'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
              <button
                onClick={loadCounts}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-700 bg-neutral-800 px-6 py-2.5 text-sm font-semibold text-neutral-200 transition-all hover:bg-neutral-700 active:scale-95"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh results
              </button>
              <button
                onClick={restart}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-neutral-950 transition-all hover:bg-emerald-400 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                Answer again
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
