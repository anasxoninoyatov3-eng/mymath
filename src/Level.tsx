import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useUserStore } from '@/userStore';
import { PLACEMENT, GROUPS, groupFor } from '@/data/placement';
import { Tex } from '@/components/Tex';
import { Mascot } from '@/components/Mascot';

export const LevelPage = () => {
  const updateProfile = useUserStore((s) => s.updateProfile);
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const question = PLACEMENT[index];

  const answer = (choice: number) => {
    const score = right + (choice === question.correct ? 1 : 0);
    setRight(score);
    setIndex(index + 1);
    if (index === PLACEMENT.length - 1) updateProfile({ group: groupFor(score) });
  };

  if (!question) {
    const group = GROUPS[groupFor(right)];
    return (
      <div className="mx-auto max-w-md px-4 py-10 text-center">
        <Mascot className="mx-auto h-32 w-32" />
        <div className="card mt-4 p-8">
          <p className="label">Natija: {right}/{PLACEMENT.length}</p>
          <h1 className="mt-2 text-3xl font-bold">{group.name}</h1>
          <p className="mt-2 text-muted">{group.about}</p>
          <Link to="/dashboard" className="btn btn-primary mt-6 w-full">Yo‘lni boshlash <ArrowRight size={16} /></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold">Darajangizni aniqlaymiz</h1>
      <p className="mt-1 text-muted">{PLACEMENT.length} ta qisqa savol. Bilmasangiz, taxmin qilmang.</p>
      <div className="mt-5 h-3 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${(index / PLACEMENT.length) * 100}%` }} />
      </div>
      <div className="card mt-6 p-6">
        <p className="label">{index + 1}-savol / {PLACEMENT.length}</p>
        <p className="mt-2 text-lg"><Tex>{question.text}</Tex></p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {question.options.map((option, i) => (
            <button key={`${index}-${i}`} className="btn min-h-14 !text-base" onClick={() => answer(i)}><Tex>{option}</Tex></button>
          ))}
        </div>
        <button className="mt-4 w-full text-sm font-bold text-muted underline" onClick={() => answer(-1)}>Bilmayman</button>
      </div>
    </div>
  );
};
