import { useEffect, useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { Loader2, Send } from 'lucide-react';
import { useUserStore } from '@/userStore';

// flat symbol tiles scattered around the form: [symbol, left %, top %, turn, colour]
const TILES: [string, number, number, number, string][] = [
  ['π', 9, 14, -14, 'bg-brand text-white'],
  ['√', 82, 12, 12, 'bg-gold text-fg'],
  ['x', 15, 62, 18, 'bg-mint text-white'],
  ['∫', 86, 56, -10, 'bg-fg text-white'],
  ['=', 22, 34, 8, 'bg-white text-fg'],
  ['7', 76, 78, -18, 'bg-brand text-white'],
];

/** Shared frame for the sign-in and sign-up screens. */
export function AuthSheet({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-[calc(100vh-4.5rem)] lg:min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <span className="absolute inset-x-0 top-[12%] text-center font-display text-[24vw] font-bold leading-none tracking-[-0.04em] text-brand opacity-[0.12]">MATH</span>
        <div className="checker" />
        {TILES.map(([symbol, x, y, turn, colour]) => (
          <span key={symbol} className={`absolute hidden h-14 w-14 items-center justify-center rounded-2xl font-display text-2xl font-bold shadow-float md:flex ${colour}`} style={{ left: `${x}%`, top: `${y}%`, rotate: `${turn}deg` }}>
            {symbol}
          </span>
        ))}
      </div>
      <div className="card relative w-full max-w-md space-y-4 p-8">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-1 text-sm text-muted">Milliy sertifikatga tayyorgarlik</p>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Google's multicolour "G", as its sign-in branding requires. */
const GoogleLogo = () => (
  <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

const TELEGRAM_CLIENT_ID = '9244002283';

/** Telegram's own sign-in library binds to the .tg-auth-button on the page when it loads. */
export function TelegramButton() {
  const syncGoogleUser = useUserStore((s) => s.syncGoogleUser);
  const [error, setError] = useState('');

  useEffect(() => {
    const page = window as any;
    page.onTelegramAuth = async (data: { id_token?: string; error?: string }) => {
      if (!data?.id_token) return setError("Telegram bilan kirib bo'lmadi. Qayta urinib ko'ring.");
      try {
        const res = await fetch('/api/telegram', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: data.id_token }) });
        const user = await res.json();
        if (!res.ok) throw new Error(user.error);
        syncGoogleUser({ sub: `tg${user.id}`, email: `tg${user.id}@telegram.user`, name: user.name, picture: user.picture });
      } catch (e) {
        setError((e as Error).message);
      }
    };
    // loaded afresh each time, so it finds the button of this screen
    delete page.Telegram;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://oauth.telegram.org/js/telegram-login.js?6';
    script.dataset.clientId = TELEGRAM_CLIENT_ID;
    script.dataset.onauth = 'onTelegramAuth(data)';
    script.dataset.requestAccess = 'write';
    script.onerror = () => setError('Telegram yuklanmadi. Internetni tekshiring.');
    document.body.appendChild(script);
    return () => { script.remove(); delete page.onTelegramAuth; };
  }, [syncGoogleUser]);

  return (
    <>
      <button type="button" className="tg-auth-button btn w-full !py-3">
        <Send size={17} className="text-brand" /> Telegram orqali kirish
      </button>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
    </>
  );
}

export function GoogleButton() {
  const syncGoogleUser = useUserStore((s) => s.syncGoogleUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fail = () => setError("Google bilan kirib bo'lmadi. Qayta urinib ko'ring.");

  const login = useGoogleLogin({
    onSuccess: async (token) => {
      setLoading(true);
      try {
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token.access_token}` } });
        if (!res.ok) throw new Error(String(res.status));
        syncGoogleUser(await res.json());
      } catch {
        fail();
      } finally {
        setLoading(false);
      }
    },
    onError: fail,
  });

  return (
    <>
      <button type="button" className="btn w-full !py-3" onClick={() => login()} disabled={loading}>
        {loading ? <Loader2 size={17} className="animate-spin" /> : <GoogleLogo />} Google orqali kirish
      </button>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
    </>
  );
}
