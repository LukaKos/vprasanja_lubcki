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
