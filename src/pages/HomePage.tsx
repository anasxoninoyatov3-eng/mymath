import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Timer, Mic, LineChart, SearchCheck, ListOrdered, ClipboardCheck, Sparkles, Check } from 'lucide-react';
import { Formula } from '@/components/Tex';

const Hero3DCanvas = lazy(() => import('@/components/Hero3DCanvas'));

const BADGES = [
  { icon: Mic, text: 'Voice AI Ustoz faol', tone: 'bg-brand-soft text-brand', at: 'left-0 top-6 sm:left-2 sm:top-14' },
  { icon: ClipboardCheck, text: '45 ta Milliy Sertifikat savoli', tone: 'bg-spark-soft text-spark', at: 'right-0 top-0 sm:right-2 sm:top-4' },
  { icon: LineChart, text: 'Jonli grafik tahlil', tone: 'bg-mint-soft text-good', at: 'bottom-2 left-6 sm:bottom-10 sm:left-10' },
];

const MODES = [
  { icon: ListOrdered, tone: 'bg-brand-soft text-brand', title: 'Qadam-baqadam AI', text: "Qotib qolsangiz, bitta mantiqiy maslahat ochiladi." },
  { icon: Mic, tone: 'bg-spark-soft text-spark', title: 'Voice AI Ustoz', text: "O'zbekcha gapiring, ustoz ovoz bilan javob beradi." },
  { icon: LineChart, tone: 'bg-mint-soft text-good', title: 'Vizual AI', text: 'Grafik va shakllar taxtaning o\'ziga chiziladi.' },
  { icon: SearchCheck, tone: 'bg-bad-soft text-bad', title: 'Xato analizator', text: "Xato qatorni ko'rsatadi va o'xshash mashq beradi." },
];

export function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-surface">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_82%_30%,#eff6ff_0%,transparent_70%),radial-gradient(45%_55%_at_55%_95%,#ecfdf5_0%,transparent_70%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 lg:min-h-[calc(100vh-4.5rem)] lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:py-8">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-bold text-muted shadow-card">
              <Sparkles size={14} className="text-brand" /> Milliy Sertifikat: Matematika
            </p>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] sm:text-5xl xl:text-6xl">
              Matematikani <span className="text-brand">sun'iy intellekt</span> bilan oson va tez o'zlashtiring
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">O'qib o'tirmang, yeching. To'rtta AI ustoz har qadamda yoningizda, imtihon esa haqiqiysidek.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/practice" className="btn btn-primary !rounded-2xl !px-6 !py-4 !text-base">Bepul boshlash — Live AI <ArrowRight size={18} /></Link>
              <Link to="/exam" className="btn !rounded-2xl !px-6 !py-4 !text-base"><Timer size={18} /> Demo Imtihon (Fullscreen)</Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-muted">
              {['Bepul', "O'zbek tilida", "Ro'yxatsiz sinab ko'rish mumkin"].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><Check size={16} className="text-mint" /> {t}</li>
              ))}
            </ul>
          </div>

          <div className="relative h-[380px] sm:h-[520px]">
            <Suspense fallback={<div className="grid h-full place-items-center text-sm text-muted">3D sahna yuklanmoqda</div>}>
              <Hero3DCanvas />
            </Suspense>
            {BADGES.map(({ icon: Icon, text, tone, at }) => (
              <span key={text} className={`absolute flex items-center gap-2 rounded-full border border-line bg-surface/90 py-1.5 pl-1.5 pr-4 text-xs font-bold shadow-float backdrop-blur sm:text-sm ${at}`}>
                <span className={`grid h-7 w-7 place-items-center rounded-full ${tone}`}><Icon size={14} /></span> {text}
              </span>
            ))}
            <span className="card absolute bottom-16 right-0 hidden px-4 py-3 sm:block">
              <Formula tex={'\\int_0^2 x^2\\,dx = \\tfrac{8}{3}'} />
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-3xl font-extrabold">Bitta masala, to'rtta ustoz</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODES.map(({ icon: Icon, tone, title, text }) => (
            <Link to="/practice" key={title} className="card group p-6 transition hover:-translate-y-1 hover:shadow-float">
              <span className={`chip ${tone}`}><Icon size={20} /></span>
              <h3 className="mt-5 text-lg font-extrabold group-hover:text-brand">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
