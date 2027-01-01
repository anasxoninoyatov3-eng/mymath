import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Trophy, Star, ArrowRight, Zap, Shield } from 'lucide-react';

interface CurriculumItem {
  level: string;
  name: string;
  description: string;
  icon: React.ElementType;
  difficulty: number;
  topics: string[];
}

const curriculum: CurriculumItem[] = [
  {
    level: '1-4 sinf',
    name: 'Boshlang\'ich matematika',
    description: 'Sonlar, amallar va asosiy geometriya dunyosiga birinchi qadamlar.',
    icon: Star,
    difficulty: 1,
    topics: [
      'Natural sonlar va ular ustida amallar',
      'Ko\'paytirish jadvali sirlari',
      'Oddiy geometrik shakllar',
      'Vaqt va o\'lchov birliklari',
      'Mantiqiy masalalar',
    ],
  },
  {
    level: '5-6 sinf',
    name: 'O\'rta maktab asosi',
    description: 'Kasrlar, foizlar va algebraik ifodalar bilan tanishish.',
    icon: Trophy,
    difficulty: 2,
    topics: [
      'Oddiy va o\'nli kasrlar',
      'Proportsiya va foizlar',
      'Musbat va manfiy sonlar',
      'Birinchi darajali tenglamalar',
      'Kombinatorika elementlari',
    ],
  },
  {
    level: '7-9 sinf',
    name: 'Algebra va Geometriya',
    description: 'Funksiyalar, teoremalar va fazoviy tasavvurni rivojlantirish.',
    icon: Zap,
    difficulty: 3,
    topics: [
      'Pifagor teoremasi va tatbiqlari',
      'Kvadrat tenglamalar',
      'Sinuclar va kosinuslar (Trigonometriya)',
      'Aylana va ko\'pburchaklar',
      'Funksiyalar va grafiklar',
    ],
  },
  {
    level: '10-11 sinf',
    name: 'Oliy matematikaga tayyorgarlik',
    description: 'Hosilalar, integrallar va murakkab trigonometrik funksiyalar.',
    icon: BookOpen,
    difficulty: 4,
    topics: [
      'Hosila va uning tatbiqlari',
      'Integrallash asoslari',
      'Murakkab trigonometrik tenglamalar',
      'Stereometriya (Fazoviy geometriya)',
      'Ehtimollar nazariyasi',
    ],
  },
  {
    level: 'DTM/Olimpiada',
    name: 'Professional daraja',
    description: 'Kirish imtihonlari va olimpiada masalalarini yechish strategiyalari.',
    icon: Shield,
    difficulty: 5,
    topics: [
      'Murakkab parametrli tenglamalar',
      'Logarifmik va ko\'rsatkichli ifodalar',
      'Planimetriya sirlari',
      'Sektor va segment yuzalari',
      'Matematik induksiya usuli',
    ],
  },
];

export const CoursesPage = () => {
  const [level, setLevel] = useState('7-9 sinf');
  const active = curriculum.find((c) => c.level === level)!;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Nazariya</h1>
      <p className="mt-2 text-muted">Sinfingizni tanlang, mavzuni oching va AI ustoz bilan mashq qiling.</p>

      <div className="mt-8 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Darajalar">
        {curriculum.map(({ level: l, icon: Icon }) => (
          <button key={l} role="tab" aria-selected={l === level} onClick={() => setLevel(l)}
            className={`btn shrink-0 !rounded-full ${l === level ? 'btn-primary' : ''}`}>
            <Icon size={16} /> {l}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="card self-start p-6">
          <span className="chip bg-brand-soft text-brand"><active.icon size={20} /></span>
          <h2 className="mt-5 text-2xl font-extrabold">{active.name}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{active.description}</p>
          <p className="label mt-5 flex items-center gap-2">
            Murakkablik
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className={`h-2 w-2 rounded-full ${i < active.difficulty ? 'bg-spark' : 'bg-line'}`} />
            ))}
          </p>
        </div>

        <ul className="card divide-y divide-line overflow-hidden">
          {active.topics.map((topic, i) => (
            <li key={topic}>
              <Link to={`/practice?level=${encodeURIComponent(level)}&topic=${encodeURIComponent(topic)}`} className="group flex items-center gap-4 px-6 py-5 hover:bg-canvas">
                <span className="chip bg-tint text-sm font-extrabold text-muted group-hover:bg-brand-soft group-hover:text-brand">{i + 1}</span>
                <span className="flex-1 font-bold">{topic}</span>
                <ArrowRight size={18} className="text-muted group-hover:text-brand" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
