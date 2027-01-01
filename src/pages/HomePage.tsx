import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { LogoMark } from '@/components/Logo';
import { useUserStore } from '@/userStore';
import type { ShowcaseScene } from '@/showcase/scene';

interface Slide {
  tab: string;
  word: string;
  kicker: string;
  title: string;
  text: string;
  actions: { to: string; label: string }[];
  bg: string;
  ink: string;
  accent: string;
  faint?: boolean;
}

const SLIDES: Slide[] = [
  { tab: 'MyMath', word: 'MATH', kicker: 'Milliy sertifikat: matematika', title: 'Yechib o‘rganing', text: 'Sun’iy intellekt bilan matematikani oson va tez o‘zlashtiring.', actions: [{ to: '/practice', label: 'Bepul boshlash' }, { to: '/exam', label: 'Demo imtihon' }], bg: '#f7ead1', ink: '#151b33', accent: '#d8382f' },
  { tab: 'Mavzular', word: '1–45', kicker: 'Besh bo‘lim', title: 'Qadamma-qadam', text: 'Algebra, geometriya, trigonometriya, logarifm va integral.', actions: [{ to: '/practice', label: 'Masala yechish' }], bg: '#101c48', ink: '#fff4dc', accent: '#ffc23d', faint: true },
  { tab: 'AI ustoz', word: 'SUHBAT', kicker: 'Ovoz bilan', title: 'Gapiring', text: 'Savol bering, ustoz javob beradi va keyingi qadamni ko‘rsatadi.', actions: [{ to: '/practice', label: 'Ustoz bilan gaplashish' }], bg: '#c8463a', ink: '#fff4dc', accent: '#ffd978', faint: true },
  { tab: 'Imtihon', word: '180', kicker: 'To‘liq ekranda', title: 'Sinab ko‘ring', text: '45 topshiriq, javoblar varaqasi va mavzular bo‘yicha tahlil.', actions: [{ to: '/exam', label: 'Imtihonni boshlash' }], bg: '#1f5c49', ink: '#fff4dc', accent: '#ffc23d', faint: true },
  { tab: 'Boshlash', word: 'MATH', kicker: 'Sizning navbatingiz', title: 'Bugun boshlang', text: 'Ro‘yxatdan o‘tish bir daqiqa. Kalkulyator rangini tanlang.', actions: [{ to: '/register', label: 'Ro‘yxatdan o‘tish' }], bg: '#e4ecd8', ink: '#173527', accent: '#1f5c49', faint: true },
];

const FINISHES = [
  { name: 'Qizil', hex: '#b51f18' },
  { name: 'Yashil', hex: '#1f6b50' },
  { name: 'Ko‘k', hex: '#2b3a9e' },
  { name: 'Krem', hex: '#efdfbb' },
];

const LAST = SLIDES.length - 1;

/** Full-screen scenes, one idea each: wheel, swipe, arrows or a leftward mouse turn the page. */
export function HomePage() {
  const signedIn = useUserStore((s) => s.isAuthenticated);
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ShowcaseScene | null>(null);
  const lock = useRef(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const mouse = useRef<{ x: number | null; travelled: number }>({ x: null, travelled: 0 });
  const [index, setIndex] = useState(0);
  const [finish, setFinish] = useState(FINISHES[0].hex);
  const [ready, setReady] = useState(false);
  const [noWebgl, setNoWebgl] = useState(false);
  const slide = SLIDES[index];

  const step = useCallback((dir: number) => setIndex((i) => Math.max(0, Math.min(LAST, i + dir))), []);

  useEffect(() => {
    let dropped = false;
    // three.js is heavy: the words appear first, the toys a moment later
    Promise.all([import('@/showcase/scene'), document.fonts.ready])
      .then(([{ createShowcaseScene }]) => {
        if (dropped || !host.current) return;
        scene.current = createShowcaseScene(host.current, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        setReady(true);
      })
      .catch(() => !dropped && setNoWebgl(true));
    return () => {
      dropped = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => { scene.current?.setSlide(index); }, [index, ready]);
  useEffect(() => { scene.current?.setFinish(finish); }, [finish, ready]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) step(1);
      if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  // one wheel gesture turns one page (trackpads send a long tail of events)
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) < 8) return;
    const now = Date.now();
    if (now < lock.current) {
      lock.current = Math.max(lock.current, now + 180);
      return;
    }
    lock.current = now + 900;
    step(Math.sign(e.deltaY));
  };

  // only leftward mouse travel counts, so bringing the mouse back does not undo it
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const m = mouse.current;
    if ((e.target as Element).closest('a, button, header')) {
      m.x = null;
      m.travelled = 0;
      return;
    }
    const moved = m.x === null ? 0 : m.x - e.clientX;
    m.x = e.clientX;
    if (Date.now() < lock.current || moved <= 0) return;
    m.travelled += moved;
    if (m.travelled < window.innerWidth * 0.3) return;
    m.travelled = 0;
    lock.current = Date.now() + 1000;
    step(1);
  };

  return (
    <main
      onWheel={onWheel}
      onPointerMove={onPointerMove}
      onPointerLeave={() => (mouse.current.x = null)}
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const from = touch.current;
        if (!from) return;
        const dx = e.changedTouches[0].clientX - from.x, dy = e.changedTouches[0].clientY - from.y;
        const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
        if (Math.abs(d) > 50) step(d < 0 ? 1 : -1);
      }}
      className="fixed inset-0 touch-none select-none overflow-hidden transition-colors duration-700"
      style={{ backgroundColor: slide.bg, color: slide.ink }}
    >
      {/* the giant word sits behind the see-through 3D canvas */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[14%] flex justify-center">
        <span key={index} className="rise whitespace-nowrap font-display font-bold leading-none tracking-[-0.04em]"
          style={{ color: slide.accent, fontSize: `min(${128 / slide.word.length}vw, 48vh)`, opacity: slide.faint ? 0.22 : 1 }}>
          {slide.word}
        </span>
      </div>
      <div aria-hidden className="checker" />
      <div ref={host} aria-hidden className="absolute inset-0" />

      <header className="absolute inset-x-0 top-0 z-10 flex h-20 items-center justify-between border-b px-5 md:px-10" style={{ borderColor: `${slide.ink}22` }}>
        <Link to="/" className="flex items-center gap-2.5">
          <LogoMark />
          <span className="font-display text-lg font-bold">MyMath</span>
        </Link>
        <nav className="hidden gap-8 md:flex" aria-label="Bo‘limlar">
          {SLIDES.map((s, i) => (
            <button key={s.tab} type="button" onClick={() => setIndex(i)} aria-current={i === index}
              className={`border-b-2 py-1 text-sm font-bold transition-opacity ${i === index ? 'opacity-100' : 'border-transparent opacity-60 hover:opacity-100'}`}
              style={i === index ? { borderColor: slide.accent } : undefined}>
              {s.tab}
            </button>
          ))}
        </nav>
        <Link to={signedIn ? '/dashboard' : '/login'} className="flex h-10 items-center rounded-full px-4 text-sm font-bold hover:underline">
          {signedIn ? 'O‘rganish' : 'Kirish'}
        </Link>
      </header>

      <section key={index} aria-live="polite" className="rise absolute bottom-20 left-5 right-5 z-10 md:bottom-24 md:left-10 md:right-auto md:max-w-lg">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] opacity-80">✦ {slide.kicker} ✦</p>
        <h1 className="mt-2 font-display text-[clamp(2.2rem,4.6vw,4rem)] font-medium italic leading-none">{slide.title}</h1>
        <p className="mt-3 max-w-[38ch] text-[15px] font-semibold opacity-85">{slide.text}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {slide.actions.map((a, i) => (
            <Link key={a.label} to={a.to} className={`inline-flex h-12 items-center gap-3 rounded-full px-6 text-[15px] font-bold shadow-lg transition-transform hover:scale-[1.04] active:scale-95 ${i ? 'bg-white text-slate-900' : ''}`}
              style={i ? undefined : { background: slide.accent, color: slide.bg }}>
              {a.label} <ArrowRight size={16} />
            </Link>
          ))}
          {index === LAST && FINISHES.map((f) => (
            <button key={f.hex} type="button" onClick={() => setFinish(f.hex)} aria-label={f.name} aria-pressed={finish === f.hex}
              className={`h-9 w-9 rounded-full border-4 border-white shadow-lg transition-transform hover:scale-110 ${finish === f.hex ? 'scale-125' : ''}`} style={{ background: f.hex }} />
          ))}
        </div>
      </section>

      <footer className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between px-5 pb-5 text-xs font-bold md:px-10">
        <button type="button" onClick={() => step(index === LAST ? -LAST : 1)} className="flex items-center gap-2 opacity-70 hover:opacity-100">
          <ArrowLeft size={16} className="animate-pulse" />
          <span className="hidden md:inline">Sichqonchani chapga suring</span>
          <span className="md:hidden">Suring yoki bosing</span>
        </button>
        <span className="tabular-nums opacity-70">{String(index + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}</span>
      </footer>

      {noWebgl && <p className="absolute inset-x-0 top-24 text-center text-sm font-bold">Brauzeringizda 3D (WebGL) ishlamayapti.</p>}
    </main>
  );
}
