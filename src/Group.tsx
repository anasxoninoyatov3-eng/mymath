import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Volume2, Square, Send, Sparkles, ArrowRight, Users } from 'lucide-react';
import { useUserStore } from '@/userStore';
import { GROUPS, PROBLEM_LEVEL } from '@/data/placement';
import { PRACTICE_PROBLEMS } from '@/data/practiceProblems';
import { speak, stopSpeaking, unlockAudio, voiceCaps } from '@/lib/voice';
import { Tex } from '@/components/Tex';
import { Mascot } from '@/components/Mascot';

interface Room {
  on: boolean;
  ai?: boolean;
  members: string[];
  messages: { name: string; text: string; at: number; ai?: boolean }[];
  lesson: string | null;
}

export const GroupPage = () => {
  const user = useUserStore((s) => s.user);
  const [room, setRoom] = useState<Room | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [steps, setSteps] = useState(0);
  const [talking, setTalking] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const level = user?.group;

  // everyone in a group gets the same problem on the same day
  const pool = level ? PRACTICE_PROBLEMS.filter((p) => PROBLEM_LEVEL[p.id] === GROUPS[level].order[0]) : [];
  const problem = pool[Math.floor((Date.now() + 5 * 3600_000) / 86_400_000) % (pool.length || 1)];

  const call = useCallback(async (message?: { text: string; ask: boolean }) => {
    if (!user?.group || !problem) return false;
    const query = { group: user.group, id: user.id, name: user.firstName, topic: `${problem.title}: ${problem.statement}` };
    try {
      const res = message
        ? await fetch('/api/group', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...query, ...message }) })
        : await fetch(`/api/group?${new URLSearchParams(query)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setRoom(data);
      setError('');
      return true;
    } catch (e) {
      setError((e as Error).message || 'Aloqa yo‘q');
      return false;
    }
  }, [user?.group, user?.id, user?.firstName, problem]);

  useEffect(() => {
    void call();
    const id = window.setInterval(() => { if (!document.hidden) void call(); }, 6000);
    return () => { clearInterval(id); stopSpeaking(); };
  }, [call]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [room?.messages?.length]);

  if (!user?.group) return <Navigate to="/level" replace />;
  const group = GROUPS[user.group];

  const send = async (ask: boolean) => {
    if (!text.trim() || busy) return;
    setBusy(true);
    if (await call({ text, ask })) setText('');
    setBusy(false);
  };

  const listen = async () => {
    if (talking) { stopSpeaking(); setTalking(false); return; }
    unlockAudio();
    setTalking(true);
    const lesson = room?.lesson ?? [problem.statement, ...problem.steps.slice(0, steps).flatMap((s) => [s.ask, s.done])].join('. ');
    await speak(lesson, await voiceCaps(), () => setTalking(false));
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section className="min-w-0 space-y-5">
        <div className="flex items-center gap-4 rounded-3xl border-b-[6px] border-[#7f1d19] bg-brand px-6 py-5 text-white">
          <Mascot className="h-20 w-20 shrink-0" />
          <div>
            <h1 className="text-2xl font-bold">{group.name}</h1>
            <p className="mt-1 text-sm font-bold opacity-85">Bugungi umumiy dars: {problem.title}</p>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <p className="label">Bugungi masala</p>
            <button className="btn !py-1.5" onClick={listen}>{talking ? <Square size={15} /> : <Volume2 size={15} />} {talking ? 'To‘xtatish' : 'Tinglash'}</button>
          </div>
          <p className="mt-2 text-lg"><Tex>{problem.statement}</Tex></p>
          {room?.lesson ? (
            <p className="mt-4 whitespace-pre-line leading-relaxed"><Tex>{room.lesson}</Tex></p>
          ) : (
            <>
              <ol className="mt-4 space-y-3">
                {problem.steps.slice(0, steps).map((s, i) => (
                  <li key={i} className="rounded-2xl bg-tint px-4 py-3">
                    <p className="font-bold">{i + 1}-qadam. <Tex>{s.ask}</Tex></p>
                    <p className="mt-1 text-sm text-muted"><Tex>{s.hints.join(' ')}</Tex></p>
                  </li>
                ))}
              </ol>
              {steps < problem.steps.length && <button className="btn mt-4" onClick={() => setSteps(steps + 1)}>{steps ? 'Keyingi qadam' : 'Darsni boshlash'}</button>}
            </>
          )}
          <Link to={`/practice?p=${problem.id}`} className="btn btn-primary mt-5 w-full">Masalani yechish <ArrowRight size={16} /></Link>
        </div>
      </section>

      <aside className="card flex h-[70vh] min-h-[420px] flex-col p-4 lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
        <h2 className="text-lg font-bold">Guruh suhbati</h2>
        {room?.on && (
          <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-muted"><Users size={14} /> {room.members.length} a’zo: {room.members.slice(0, 6).join(', ')}</p>
        )}
        <div className="my-3 flex-1 space-y-2 overflow-y-auto" aria-live="polite">
          {room && !room.on && <p className="rounded-2xl bg-tint p-4 text-sm text-muted">Guruh suhbati hali yoqilmagan. Umumiy darsni hozircha shu sahifada o‘qishingiz mumkin.</p>}
          {room?.on && room.messages.length === 0 && <p className="text-sm text-muted">Hali xabar yo‘q. Birinchi bo‘lib yozing.</p>}
          {room?.messages?.map((m) => (
            <div key={`${m.at}-${m.name}`} className={`rounded-2xl px-3 py-2 text-sm ${m.ai ? 'bg-spark-soft' : 'bg-tint'}`}>
              <p className="text-xs font-extrabold text-brand">{m.name}</p>
              <p><Tex>{m.text}</Tex></p>
            </div>
          ))}
          <div ref={end} />
        </div>
        {error && <p className="mb-2 text-sm text-bad" role="alert">{error}</p>}
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void send(false); }}>
          <input className="field" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Xabar yozing" aria-label="Xabar" disabled={!room?.on} />
          <div className="grid grid-cols-2 gap-2">
            <button type="submit" className="btn" disabled={!room?.on || busy || !text.trim()}><Send size={15} /> Yuborish</button>
            <button type="button" className="btn btn-primary" disabled={!room?.ai || busy || !text.trim()} onClick={() => send(true)}><Sparkles size={15} /> AI ustozdan</button>
          </div>
        </form>
      </aside>
    </div>
  );
};
