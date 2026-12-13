import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  RefreshCw,
  RotateCcw,
  Send,
  Users,
} from 'lucide-react';
import { supabase } from '@/supabase';
import { NAMES, type PersonName } from '@/questions';

type Phase = 'quiz' | 'done';

interface Question {
  id: number;
  text: string;
}

type PersonCounts = Record<PersonName, number>;
type VoteCounts = Record<number, PersonCounts>;

function emptyCounts(): PersonCounts {
  return { nika: 0, maria: 0, tai: 0, ziga: 0, azbe: 0, luka: 0 };
}

async function fetchQuestions(): Promise<Question[]> {
  const { data, error } = await supabase
    .from('questions')
    .select('id, question')
    .order('id', { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: Number(row.id),
    text: String(row.question),
  }));
}

async function fetchCounts(questions: Question[]): Promise<VoteCounts> {
  const { data, error } = await supabase
    .from('votes')
    .select('question_id, name');

  if (error) throw error;

  const counts: VoteCounts = {};
  for (const question of questions) counts[question.id] = emptyCounts();

  for (const vote of data ?? []) {
    const questionCounts = counts[Number(vote.question_id)];
    const person = String(vote.name).toLowerCase() as PersonName;

    if (questionCounts && NAMES.includes(person)) {
      questionCounts[person] += 1;
    }
  }

  return counts;
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('quiz');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, PersonName>>({});
  const [counts, setCounts] = useState<VoteCounts | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const loadedQuestions = await fetchQuestions();
        if (!mounted) return;

        setQuestions(loadedQuestions);
        const loadedCounts = await fetchCounts(loadedQuestions);
        if (!mounted) return;
        setCounts(loadedCounts);
      } catch (loadError) {
        if (mounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Could not load questions. Please try again.',
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const question = questions[current];
  const selected = question ? answers[question.id] : undefined;

  const choose = (name: PersonName) => {
    if (!question) return;
    setError(null);
    setAnswers((previous) => ({ ...previous, [question.id]: name }));
  };

  const submit = async () => {
    if (questions.length === 0 || questions.some((item) => !answers[item.id])) {
      setError('Please answer every question before submitting.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Use the real question IDs fetched from Supabase, not hard-coded IDs.
      // Normalize names to lowercase to match the allowed_names/check constraint.
      const rows = questions.map((item) => ({
        question_id: item.id,
        name: answers[item.id].toLowerCase(),
      }));

      const { error: insertError } = await supabase.from('votes').insert(rows);
      if (insertError) throw insertError;

      setCounts(await fetchCounts(questions));
      setPhase('done');
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Your answers could not be saved. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const restart = () => {
    setAnswers({});
    setCurrent(0);
    setPhase('quiz');
    setError(null);
  };

  const totalVotes = counts
    ? Object.values(counts).reduce(
        (sum, questionCounts) =>
          sum + Object.values(questionCounts).reduce((a, b) => a + b, 0),
        0,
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
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center gap-2 py-16 text-neutral-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading questions...
          </div>
        )}

        {!loading && !error && questions.length === 0 && (
          <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 text-neutral-300">
            No questions were found in the database.
          </div>
        )}

        {!loading && phase === 'quiz' && question && counts && (
          <section className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <span className="text-sm font-medium text-neutral-400">
                Question {current + 1} of {questions.length}
              </span>
              <div className="flex gap-1.5">
                {questions.map((item, index) => (
                  <span
                    key={item.id}
                    className={`h-1.5 w-6 rounded-full transition-colors ${
                      index < current
                        ? 'bg-emerald-500'
                        : index === current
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
                onClick={() => setCurrent((value) => Math.max(0, value - 1))}
                disabled={current === 0 || submitting}
                className="rounded-lg px-4 py-2.5 text-sm font-medium text-neutral-400 transition-colors hover:text-neutral-200 disabled:pointer-events-none disabled:opacity-40"
              >
                Back
              </button>

              {current < questions.length - 1 ? (
                <button
                  onClick={() => setCurrent((value) => value + 1)}
                  disabled={!selected || submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-neutral-950 transition-all hover:bg-emerald-400 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
                >
                  Next <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={submit}
                  disabled={!selected || submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-neutral-950 transition-all hover:bg-emerald-400 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" /> Submit answers
                    </>
                  )}
                </button>
              )}
            </div>
          </section>
        )}

        {phase === 'done' && counts && (
          <section className="space-y-6">
            {questions.map((item) => {
              const questionCounts = counts[item.id] ?? emptyCounts();
              const max = Math.max(1, ...Object.values(questionCounts));
              const yourPick = answers[item.id];

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-xl"
                >
                  <h2 className="mb-1 text-lg font-semibold leading-snug">
                    {item.text}
                  </h2>
                  {yourPick && (
                    <p className="mb-5 text-sm text-neutral-400">
                      You picked{' '}
                      <span className="font-semibold capitalize text-emerald-400">
                        {yourPick}
                      </span>
                    </p>
                  )}
                  <div className="space-y-2.5">
                    {NAMES.map((name) => {
                      const votes = questionCounts[name];
                      const percentage = Math.round((votes / max) * 100);
                      const isTop = votes === max && votes > 0;

                      return (
                        <div key={name} className="relative">
                          <div
                            className={`h-10 rounded-lg transition-all duration-700 ${
                              isTop ? 'bg-emerald-500/30' : 'bg-neutral-800'
                            }`}
                            style={{ width: `${Math.max(percentage, 6)}%` }}
                          />
                          <div className="absolute inset-0 flex items-center justify-between px-4">
                            <span className="text-sm font-semibold capitalize">
                              {name}
                            </span>
                            <span className="text-sm text-neutral-300">
                              {votes} {votes === 1 ? 'vote' : 'votes'}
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
                onClick={async () => {
                  try {
                    setError(null);
                    setCounts(await fetchCounts(questions));
                  } catch (refreshError) {
                    setError(
                      refreshError instanceof Error
                        ? refreshError.message
                        : 'Could not refresh results.',
                    );
                  }
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-700 bg-neutral-800 px-6 py-2.5 text-sm font-semibold text-neutral-200 transition-all hover:bg-neutral-700 active:scale-95"
              >
                <RefreshCw className="h-4 w-4" /> Refresh results
              </button>
              <button
                onClick={restart}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-neutral-950 transition-all hover:bg-emerald-400 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" /> Answer again
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
