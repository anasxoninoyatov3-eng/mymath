import { Link, Navigate } from 'react-router-dom';
import { Check, ChevronRight, Star, Timer, BookOpen } from 'lucide-react';
import { useUserStore } from '@/userStore';
import { PRACTICE_PROBLEMS } from '@/data/practiceProblems';
import { GROUPS, PROBLEM_LEVEL } from '@/data/placement';
import { Mascot } from '@/components/Mascot';

export const DashboardPage = () => {
  const { user } = useUserStore();
  const solved = new Set(user?.topicProgress.filter((p) => p.mastered).map((p) => p.topic));
  if (!user?.group) return <Navigate to="/level" replace />;
  const group = GROUPS[user.group];
  const rank = (id: string) => group.order.indexOf(PROBLEM_LEVEL[id]);
  const road = [...PRACTICE_PROBLEMS].sort((a, b) => rank(a.id) - rank(b.id));
  const done = road.filter((p) => solved.has(p.id)).length;
  const current = road.findIndex((p) => !solved.has(p.id));

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="min-w-0">
        <div className="mb-8 rounded-3xl border-b-[6px] border-[#7f1d19] bg-brand px-6 py-5 text-white">
          <div className="flex items-center justify-between gap-3 text-sm font-bold">
            <span className="opacity-80">{group.name}</span>
            <Link to="/level" className="underline opacity-80 hover:opacity-100">Testni qayta topshirish</Link>
          </div>
          <h1 className="mt-1 text-2xl font-bold">Salom, {user.firstName || 'do‘stim'}!</h1>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-black/20">
              <div className="h-full rounded-full bg-gold" style={{ width: `${(done / PRACTICE_PROBLEMS.length) * 100}%` }} />
            </div>
            <span className="text-sm font-extrabold tabular-nums">{done}/{PRACTICE_PROBLEMS.length}</span>
          </div>
        </div>

        {/* the road: one round key per problem */}
        <ol className="flex flex-col items-center gap-6 pb-6">
          {road.map((p, i) => {
            const isDone = solved.has(p.id);
            const isCurrent = i === current;
            const colour = isDone ? 'bg-gold border-[#d48f00] text-fg' : isCurrent ? 'bg-brand border-[#7f1d19] text-white' : 'bg-white border-[#d6c5a2] text-muted';
            return (
              <li key={p.id} className="flex flex-col items-center" style={{ transform: `translateX(${Math.round(Math.sin(i * 1.15) * 70)}px)` }}>
                {isCurrent && <span className="mb-2 animate-bounce rounded-xl border-2 border-line bg-white px-3 py-1 text-sm font-extrabold text-brand motion-reduce:animate-none">Boshlash</span>}
                <Link to={`/practice?p=${p.id}`} aria-label={`${p.title}${isDone ? ' (yechilgan)' : ''}`}
                  className={`grid h-[76px] w-[76px] place-items-center rounded-full border-b-8 shadow-card transition-transform hover:-translate-y-1 active:translate-y-1 active:border-b-2 ${colour}`}>
                  {isDone ? <Check size={34} strokeWidth={3} /> : <Star size={32} fill={isCurrent ? 'currentColor' : 'none'} />}
                </Link>
                <span className="mt-2 max-w-48 text-center text-sm font-bold leading-tight">{p.title}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <div className="flex flex-col items-center">
          <p className="relative mb-3 rounded-2xl border-2 border-line bg-white px-4 py-2 text-center text-sm font-bold">
            {done === 0 ? 'Birinchi yulduzni bosing, birga yechamiz!' : done < PRACTICE_PROBLEMS.length ? 'Zo‘r ketyapsiz! Keyingisiga o‘tamizmi?' : 'Hammasi yechildi. Endi imtihon!'}
            <span className="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-line bg-white" />
          </p>
          <Mascot />
          <p className="mt-2 flex items-center gap-1.5 text-lg font-extrabold text-spark"><Star size={20} fill="#ffc23d" /> {user.xp ?? 0} XP</p>
        </div>

        {[
          { to: '/exam', icon: Timer, tone: 'bg-spark-soft text-spark', title: 'Sinov imtihoni', text: '45 topshiriq' },
          { to: '/courses', icon: BookOpen, tone: 'bg-mint-soft text-good', title: 'Nazariya', text: 'Mavzular bo‘yicha' },
        ].map(({ to, icon: Icon, tone, title, text }) => (
          <Link key={to} to={to} className="card flex items-center gap-3 p-4 transition hover:-translate-y-1">
            <span className={`chip ${tone}`}><Icon size={20} /></span>
            <span className="flex-1"><b className="block">{title}</b><span className="text-sm text-muted">{text}</span></span>
            <ChevronRight size={18} className="text-muted" />
          </Link>
        ))}
      </aside>
    </div>
  );
};
