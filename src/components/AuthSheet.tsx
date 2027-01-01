import { useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { Loader2, LogIn } from 'lucide-react';
import { useUserStore } from '@/userStore';

/** Shared frame for the sign-in and sign-up screens. */
export function AuthSheet({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <div className="sheet space-y-4 p-8">
        <div className="text-center">
          <p className="label">Hisob</p>
          <h1 className="mt-2 text-2xl font-extrabold">{title}</h1>
        </div>
        {children}
      </div>
    </div>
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
        {loading ? <Loader2 size={17} className="animate-spin" /> : <LogIn size={17} />} Google orqali kirish
      </button>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
    </>
  );
}
