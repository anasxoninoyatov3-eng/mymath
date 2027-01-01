import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Timer, PenTool, Mic, LineChart, SearchCheck, ListOrdered } from 'lucide-react';
import type { SculptureParams } from '@/components/Hero3DCanvas';
import { Formula } from '@/components/Tex';

const Hero3DCanvas = lazy(() => import('@/components/Hero3DCanvas'));

const SLIDERS: { key: keyof SculptureParams; label: string; min: number; max: number }[] = [
  { key: 'frequency', label: 'Chastota', min: 0.5, max: 5 },
  { key: 'amplitude', label: 'Amplituda', min: 0, max: 1 },
  { key: 'curvature', label: 'Egrilik', min: -1, max: 1 },
  { key: 'morph', label: "Egar / to'lqin", min: 0, max: 1 },
];

const MODES = [
  { icon: ListOrdered, title: 'Qadam-baqadam', text: "Qotib qolganda bitta qator maslahat." },
  { icon: Mic, title: 'Ovozli ustoz', text: "Fikringizni ayting, qisqa javob eshiting." },
  { icon: LineChart, title: 'Vizual', text: 'Funksiya, uchburchak va yuza shu zahoti chiziladi.' },
  { icon: SearchCheck, title: 'Xato analizator', text: 'Aynan qaysi qatorda xato borligini ko\'rsatadi.' },
];

export function HomePage() {
  const [params, setParams] = useState<SculptureParams>({ frequency: 2, amplitude: 0.45, curvature: 0.6, morph: 0.25 });

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16">
      <section className="grid items-stretch gap-6 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex flex-col justify-center">
          <p className="label">Milliy sertifikat / Matematika</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            O'qib emas,<br /><span className="text-amber">yechib</span> tayyorlaning.
          </h1>
          <p className="mt-5 max-w-md text-muted">45 topshiriqlik sinov imtihoni, har bir qadamni tekshiradigan AI ustozlar va jonli chizma taxtasi.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/practice" className="btn btn-amber !px-5 !py-3"><PenTool size={17} /> Live AI Amaliyot <ArrowUpRight size={16} /></Link>
            <Link to="/exam" className="btn !px-5 !py-3"><Timer size={17} /> Milliy Sertifikat Demo Imtihon</Link>
          </div>
        </div>

        <div className="sheet flex flex-col">
          <div className="flex items-center justify-between border-b border-rule px-4 py-2">
            <span className="label">Jonli model</span>
            <span className="text-xs text-cyan">
              <Formula tex={`z = ${params.curvature.toFixed(1)}(u^2 - v^2)\\,(1-m) + ${params.amplitude.toFixed(2)}\\sin(${params.frequency.toFixed(1)}u)\\cos(${params.frequency.toFixed(1)}v)\\,m`} />
            </span>
          </div>
          <div className="h-[340px] sm:h-[420px]">
            <Suspense fallback={<p className="label p-6">3D model yuklanmoqda</p>}>
              <Hero3DCanvas params={params} />
            </Suspense>
          </div>
          <div className="grid gap-x-6 gap-y-3 border-t border-rule p-4 sm:grid-cols-2">
            {SLIDERS.map((s) => (
              <label key={s.key} className="block">
                <span className="label flex justify-between"><span>{s.label}</span><span className="text-ivory">{params[s.key].toFixed(2)}</span></span>
                <input type="range" min={s.min} max={s.max} step={0.01} value={params[s.key]} className="w-full accent-amber"
                  onChange={(e) => setParams((p) => ({ ...p, [s.key]: Number(e.target.value) }))} />
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="grid border-l border-t border-rule sm:grid-cols-2 lg:grid-cols-4">
        {MODES.map(({ icon: Icon, title, text }, i) => (
          <Link to="/practice" key={title} className="group border-b border-r border-rule bg-panel p-5 hover:bg-raised">
            <div className="flex items-center justify-between">
              <Icon size={20} className="text-cyan" />
              <span className="label">0{i + 1}</span>
            </div>
            <h2 className="mt-6 font-bold group-hover:text-amber">{title}</h2>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
