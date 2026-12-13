export const NAMES = ['nika', 'maria', 'tai', 'ziga', 'azbe', 'luka'] as const;

export type PersonName = (typeof NAMES)[number];

export interface Question {
  id: number;
  text: string;
}

export const QUESTIONS: Question[] = [
  { id: 1, text: 'Who is most likely to become famous one day?' },
  { id: 2, text: 'Who would survive the longest in the wilderness?' },
  { id: 3, text: 'Who tells the best jokes?' },
  { id: 4, text: 'Who is the smartest of the group?' },
];
