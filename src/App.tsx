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
