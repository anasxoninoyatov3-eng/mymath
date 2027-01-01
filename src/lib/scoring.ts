import { EXAM_QUESTIONS, TOPICS, Topic } from '@/data/examProblems';
import { matches } from '@/lib/latex';

export type Answers = Record<string, string>;
export const answerKey = (no: number, part?: string) => (part ? `${no}${part}` : `${no}`);

export interface Item { key: string; no: number; topic: Topic; difficulty: number; correct: boolean; answered: boolean }

export function gradeItems(answers: Answers): Item[] {
  return EXAM_QUESTIONS.flatMap((q): Item[] => {
    if (q.kind === 'choice') {
      const a = answers[answerKey(q.no)];
      return [{ key: answerKey(q.no), no: q.no, topic: q.topic, difficulty: q.difficulty, answered: a !== undefined, correct: a === String(q.correct) }];
    }
    return q.parts.map((p) => {
      const key = answerKey(q.no, p.label);
      const a = answers[key] ?? '';
      return { key, no: q.no, topic: q.topic, difficulty: p.difficulty, answered: !!a.trim(), correct: matches(a, p.answer) };
    });
  });
}

/** Maximum-likelihood ability under the Rasch model with assumed item difficulties. */
function ability(items: Item[]): number {
  const raw = items.filter((i) => i.correct).length;
  // extreme scores have no finite estimate, so pull them half a point inward
  const target = Math.min(items.length - 0.5, Math.max(0.5, raw));
  let lo = -6, hi = 6;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    const expected = items.reduce((s, i) => s + 1 / (1 + Math.exp(i.difficulty - mid)), 0);
    if (expected < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const GRADES: [number, string][] = [[70, 'A+'], [65, 'A'], [60, 'B+'], [55, 'B'], [50, 'C+'], [46, 'C']];

export function report(answers: Answers) {
  const items = gradeItems(answers);
  const theta = ability(items);
  const score = Math.max(0, Math.min(100, 50 + 10 * theta));
  return {
    items,
    theta,
    score: Number(score.toFixed(1)),
    grade: GRADES.find(([min]) => score >= min)?.[1] ?? 'Sertifikatsiz',
    raw: items.filter((i) => i.correct).length,
    total: items.length,
    topics: TOPICS.map((topic) => {
      const mine = items.filter((i) => i.topic === topic);
      return { topic, correct: mine.filter((i) => i.correct).length, total: mine.length };
    }),
  };
}
