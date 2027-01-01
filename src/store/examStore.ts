import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EXAM_MINUTES } from '@/data/examProblems';
import type { Answers } from '@/lib/scoring';

export interface Violation { at: number; reason: string }

interface ExamState {
  status: 'idle' | 'active' | 'finished';
  deadline: number;
  current: number;
  answers: Answers;
  flags: number[];
  violations: Violation[];
  /** Why the attempt was locked; empty when it ended normally. */
  blocked: string;
  scratch: string;
  start: () => void;
  finish: () => void;
  reset: () => void;
  goto: (no: number) => void;
  answer: (key: string, value: string) => void;
  toggleFlag: (no: number) => void;
  block: (reason: string) => void;
  setScratch: (data: string) => void;
}

const blank = { status: 'idle' as const, deadline: 0, current: 1, answers: {}, flags: [], violations: [], blocked: '', scratch: '' };

/** Persisted so that an accidental reload resumes the same attempt with the same deadline. */
export const useExamStore = create<ExamState>()(
  persist(
    (set) => ({
      ...blank,
      start: () => set({ ...blank, status: 'active', deadline: Date.now() + EXAM_MINUTES * 60_000 }),
      finish: () => set({ status: 'finished' }),
      reset: () => set(blank),
      goto: (current) => set({ current }),
      answer: (key, value) => set((s) => (s.status === 'active' && Date.now() <= s.deadline ? { answers: { ...s.answers, [key]: value } } : s)),
      toggleFlag: (no) => set((s) => ({ flags: s.flags.includes(no) ? s.flags.filter((n) => n !== no) : [...s.flags, no] })),
      block: (reason) => set((s) => (s.status === 'active'
        ? { status: 'finished', blocked: reason, violations: [...s.violations, { at: Date.now(), reason }] }
        : s)),
      setScratch: (scratch) => set({ scratch }),
    }),
    { name: 'exam-attempt' },
  ),
);
