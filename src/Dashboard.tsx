import { Link } from 'react-router-dom';
import { Flame, Star, ArrowRight, Timer, PenTool, BookOpen, CheckCircle2 } from 'lucide-react';
import { useUserStore } from '@/userStore';
import { KnowledgeLevel } from '@/types';

const GRADES = Array.from({ length: 11 }, (_, i) => `${i + 1}-sinf` as KnowledgeLevel);

const ACTIONS = [
  { to: '/practice', icon: PenTool, tone: 'bg-brand-soft text-brand', title: 'AI bilan mashq', text: "Masalani qadamma-qadam yeching." },
  { to: '/exam', icon: Timer, tone: 'bg-spark-soft text-spark', title: 'Sinov imtihoni', text: "45 topshiriq, to'liq ekranda." },
  { to: '/courses', icon: BookOpen, tone: 'bg-mint-soft text-good', title: 'Nazariya', text: 'Sinfingizga mos mavzular.' },
];

export const DashboardPage = () => {
  const { user, updateProfile } = useUserStore();
  const mastered = user?.topicProgress.filter((p) => p.mastered).length ?? 0;
  const stats = [
    { icon: Flame, tone: 'bg-spark-soft text-spark', value: user?.streak ?? 0, label: 'Kunlik seriya' },
    { icon: Star, tone: 'bg-brand-soft text-brand', value: user?.xp ?? 0, label: 'Umumiy XP' },
    { icon: CheckCircle2, tone: 'bg-mint-soft text-good', value: mastered, label: "O'zlashtirilgan mavzu" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <header>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Xush kelibsiz, <span className="text-brand">{user?.firstName || "O'quvchi"}</span></h1>
        <p className="mt-2 text-muted">{user?.xp ? "Ajoyib ketyapsiz, shunday davom eting." : 'Birinchi masalani yechishga tayyormisiz?'}</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ icon: Icon, tone, value, label }) => (
          <div key={label} className="card flex items-center gap-4 p-5">
            <span className={`chip ${tone}`}><Icon size={20} /></span>
            <div><p className="text-2xl font-extrabold">{value}</p><p className="label">{label}</p></div>
          </div>
        ))}
      </div>

      <div className="card p-6">
        <h2 className="text-xl font-extrabold">Sinfingiz</h2>
        <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-11">
          {GRADES.map((g) => (
            <button key={g} aria-pressed={user?.currentLevel === g} onClick={() => updateProfile({ currentLevel: g })}
              className={`btn !px-0 ${user?.currentLevel === g ? 'btn-primary' : ''}`} aria-label={g}>
              {g.split('-')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {ACTIONS.map(({ to, icon: Icon, tone, title, text }) => (
          <Link key={to} to={to} className="card group p-6 transition hover:-translate-y-1 hover:shadow-float">
            <span className={`chip ${tone}`}><Icon size={20} /></span>
            <h3 className="mt-5 flex items-center gap-2 text-lg font-extrabold group-hover:text-brand">{title} <ArrowRight size={16} /></h3>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};
