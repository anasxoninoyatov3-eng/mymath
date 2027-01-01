import { useState } from 'react';
import { Mail, GraduationCap, Trophy, Flame, Pencil, Save, CheckCircle2, XCircle } from 'lucide-react';
import { useUserStore } from '@/userStore';
import { KnowledgeLevel } from '@/types';

const LEVELS = Array.from({ length: 11 }, (_, i) => `${i + 1}-sinf` as KnowledgeLevel);

export const ProfilePage = () => {
  const { user, updateProfile, sendVerificationCode } = useUserStore();
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [level, setLevel] = useState<KnowledgeLevel>(user?.currentLevel ?? '5-sinf');
  if (!user) return null;

  const toggle = () => {
    if (editing) updateProfile({ firstName, lastName, currentLevel: level });
    setEditing(!editing);
  };

  const stats = [
    { icon: Trophy, tone: 'bg-spark-soft text-spark', label: 'XP', value: user.xp },
    { icon: Flame, tone: 'bg-brand-soft text-brand', label: 'Seriya', value: `${user.streak} kun` },
    { icon: GraduationCap, tone: 'bg-mint-soft text-good', label: "O'zlashtirilgan", value: user.topicProgress.filter((p) => p.mastered).length },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="card flex flex-col items-start gap-6 p-6 sm:flex-row sm:p-8">
        {user.picture ? (
          <img src={user.picture} alt="" className="h-24 w-24 rounded-3xl object-cover" />
        ) : (
          <span className="grid h-24 w-24 place-items-center rounded-3xl bg-brand text-3xl font-extrabold text-white">{user.firstName[0]}{user.lastName[0] ?? ''}</span>
        )}
        <div className="min-w-0 flex-1 space-y-3">
          {editing ? (
            <div className="grid gap-2 sm:grid-cols-3">
              <input className="field" value={firstName} onChange={(e) => setFirstName(e.target.value)} aria-label="Ism" placeholder="Ism" />
              <input className="field" value={lastName} onChange={(e) => setLastName(e.target.value)} aria-label="Familiya" placeholder="Familiya" />
              <select className="field" value={level} onChange={(e) => setLevel(e.target.value as KnowledgeLevel)} aria-label="Sinf">
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold">{user.firstName} {user.lastName}</h1>
              <p className="inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">{user.currentLevel}</p>
            </>
          )}
          <p className="flex items-center gap-2 break-all text-sm text-muted"><Mail size={16} className="shrink-0" /> {user.email}</p>
          {user.isEmailVerified ? (
            <p className="flex items-center gap-2 text-sm font-bold text-good"><CheckCircle2 size={16} /> Tasdiqlangan</p>
          ) : (
            <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-spark">
              <XCircle size={16} /> Tasdiqlanmagan
              <button className="text-brand underline" onClick={() => sendVerificationCode(user.email)}>Kod yuborish</button>
            </p>
          )}
        </div>
        <button className="btn btn-primary" onClick={toggle}>{editing ? <Save size={16} /> : <Pencil size={16} />} {editing ? 'Saqlash' : 'Tahrirlash'}</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ icon: Icon, tone, label, value }) => (
          <div key={label} className="card flex items-center gap-4 p-5">
            <span className={`chip ${tone}`}><Icon size={20} /></span>
            <div><p className="text-2xl font-extrabold">{value}</p><p className="label">{label}</p></div>
          </div>
        ))}
      </div>

      {user.topicProgress.length > 0 && (
        <div className="card p-6">
          <h2 className="text-xl font-extrabold">Mavzular bo'yicha taraqqiyot</h2>
          <ul className="mt-4 divide-y divide-line">
            {user.topicProgress.map((p) => (
              <li key={`${p.topic}-${p.level}`} className="flex items-center gap-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{p.topic}</p>
                  <p className="text-xs text-muted">{p.level} · {p.attempts} urinish</p>
                </div>
                {p.testScore !== null && <span className="font-extrabold">{p.testScore}%</span>}
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${p.mastered ? 'bg-mint-soft text-good' : 'bg-spark-soft text-spark'}`}>{p.mastered ? "O'zlashtirilgan" : 'Jarayonda'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
