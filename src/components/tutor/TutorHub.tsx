import { useState } from 'react';
import { ListOrdered, Mic, LineChart, SearchCheck } from 'lucide-react';
import type { PracticeProblem, Step, PlotFn } from '@/data/practiceProblems';
import { StepSolverAI } from './StepSolverAI';
import { VoiceAITutor } from './VoiceAITutor';
import { VisualAI } from './VisualAI';
import { MistakeAnalyzerAI } from './MistakeAnalyzerAI';

export interface TutorContext {
  problem: PracticeProblem;
  step: Step | undefined;
  stepIndex: number;
  hintCount: number;
  stuck: boolean;
  wrong: string | null;
  showHint: () => void;
  submit: (value: string) => boolean;
  plot: (fn: PlotFn) => void;
  clearPlots: () => void;
  plotted: PlotFn[];
}

const TABS = [
  { id: 'steps', label: 'Qadam-baqadam', icon: ListOrdered },
  { id: 'voice', label: 'Voice AI', icon: Mic },
  { id: 'visual', label: 'Vizual', icon: LineChart },
  { id: 'mistake', label: 'Xato analizator', icon: SearchCheck },
] as const;

export function TutorHub({ context }: { context: TutorContext }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('steps');
  return (
    <aside className="card flex min-h-[520px] flex-col xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)]">
      <div className="m-3 mb-0 grid grid-cols-4 gap-1 rounded-2xl bg-tint p-1" role="tablist" aria-label="AI rejimlari">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[11px] font-bold leading-tight transition ${tab === id ? 'bg-surface text-brand shadow-sm' : 'text-muted hover:text-fg'}`}>
            <Icon size={17} />{label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4" role="tabpanel">
        {tab === 'steps' && <StepSolverAI {...context} />}
        {tab === 'voice' && <VoiceAITutor {...context} />}
        {tab === 'visual' && <VisualAI {...context} />}
        {tab === 'mistake' && <MistakeAnalyzerAI {...context} />}
      </div>
    </aside>
  );
}
