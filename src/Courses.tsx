import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { PRACTICE_PROBLEMS } from '@/data/practiceProblems';
import { Tex } from '@/components/Tex';
import { useUserStore } from '@/userStore';

const TOPICS = [...new Set(PRACTICE_PROBLEMS.map((p) => p.topic))];

export const CoursesPage = () => {
  const [topic, setTopic] = useState(TOPICS[0]);
  const progress = useUserStore((s) => s.user?.topicProgress);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Nazariya</h1>
      <p className="mt-2 text-muted">Mavzuni tanlang va masalani AI ustoz bilan yeching.</p>

      <div className="mt-8 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Mavzular">
        {TOPICS.map((t) => (
          <button key={t} role="tab" aria-selected={t === topic} onClick={() => setTopic(t)} className={`btn shrink-0 ${t === topic ? 'btn-primary' : ''}`}>{t}</button>
        ))}
      </div>

      <ul className="card mt-6 divide-y divide-line overflow-hidden">
        {PRACTICE_PROBLEMS.filter((p) => p.topic === topic).map((p, i) => (
          <li key={p.id}>
            <Link to={`/practice?p=${p.id}`} className="group flex items-center gap-4 px-6 py-5 hover:bg-canvas">
              <span className="chip bg-tint text-sm font-extrabold text-muted group-hover:bg-brand-soft group-hover:text-brand">
                {progress?.some((x) => x.mastered && x.topic === p.id) ? <Check size={18} /> : i + 1}
              </span>
              <span className="min-w-0 flex-1"><b className="block">{p.title}</b><span className="text-sm text-muted"><Tex>{p.statement}</Tex></span></span>
              <ArrowRight size={18} className="shrink-0 text-muted group-hover:text-brand" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};
