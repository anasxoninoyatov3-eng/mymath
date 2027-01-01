import { useState } from 'react';
import { Trophy, Flame, Search } from 'lucide-react';
import { useUserStore } from '@/userStore';

// Sample rows: there is no shared database yet, so only the signed-in student's line is real.
const SAMPLE = [
  { name: 'Sardorbek Rahmonov', points: 4820, streak: 45 },
  { name: 'Elena Petrova', points: 4150, streak: 32 },
  { name: 'Jasur Ismoilov', points: 3900, streak: 12 },
  { name: 'Malika Karimova', points: 3640, streak: 21 },
  { name: 'Dmitry Volkov', points: 3430, streak: 8 },
  { name: 'Nigora Alimova', points: 3100, streak: 15 },
  { name: 'Artur Kim', points: 2950, streak: 4 },
  { name: 'Zahro Tuychieva', points: 2840, streak: 2 },
  { name: 'Anvar Sobirov', points: 2520, streak: 0 },
];

const PODIUM = ['bg-spark text-white', 'bg-brand text-white', 'bg-mint text-white'];

export const LeaderboardPage = () => {
  const user = useUserStore((s) => s.user);
  const [query, setQuery] = useState('');

  const rows = [
    ...SAMPLE.map((r) => ({ ...r, me: false })),
    ...(user ? [{ name: `${user.firstName} ${user.lastName}`.trim(), points: user.xp, streak: user.streak, me: true }] : []),
  ]
    .sort((a, b) => b.points - a.points)
    .map((r, i) => ({ ...r, rank: i + 1 }))
    .filter((r) => r.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-4">
        <span className="chip bg-spark-soft text-spark"><Trophy size={20} /></span>
        <div>
          <h1 className="text-3xl font-extrabold">Reyting</h1>
          <p className="text-sm text-muted">Namuna ro'yxat: faqat sizning natijangiz haqiqiy.</p>
        </div>
      </div>

      <div className="relative mt-6">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input className="field !pl-10" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="O'quvchini qidirish" aria-label="O'quvchini qidirish" />
      </div>

      <ol className="card mt-4 divide-y divide-line overflow-hidden">
        {rows.map((r) => (
          <li key={`${r.rank}-${r.name}`} className={`flex items-center gap-4 px-5 py-4 ${r.me ? 'bg-brand-soft' : ''}`}>
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ${PODIUM[r.rank - 1] ?? 'bg-tint text-muted'}`}>{r.rank}</span>
            <span className="min-w-0 flex-1 truncate font-bold">{r.name} {r.me && <span className="text-xs text-brand">(siz)</span>}</span>
            <span className="flex items-center gap-1 text-sm font-bold text-muted"><Flame size={15} className="text-spark" /> {r.streak}</span>
            <span className="w-20 text-right font-extrabold">{r.points} XP</span>
          </li>
        ))}
      </ol>
    </div>
  );
};
