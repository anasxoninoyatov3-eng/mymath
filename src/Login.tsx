import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, LogIn } from 'lucide-react';
import { useUserStore } from '@/userStore';
import { useGoogleLogin } from '@react-oauth/google';

export const LoginPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, syncGoogleUser } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard');
  }, [isAuthenticated, navigate]);

  const login = useGoogleLogin({
    onSuccess: async (token) => {
      setLoading(true);
      try {
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token.access_token}` } });
        if (!res.ok) throw new Error(String(res.status));
        syncGoogleUser(await res.json());
      } catch {
        setError("Kirib bo'lmadi. Qayta urinib ko'ring.");
      } finally {
        setLoading(false);
      }
    },
    onError: () => setError("Kirib bo'lmadi. Qayta urinib ko'ring."),
  });

  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <div className="sheet p-8 text-center">
        <p className="label">Hisob</p>
        <h1 className="mt-2 text-2xl font-extrabold">Kirish</h1>
        <p className="mt-2 text-sm text-muted">Natijalaringiz saqlanishi uchun Google hisobi bilan kiring.</p>
        <button className="btn btn-amber mt-6 w-full !py-3" onClick={() => login()} disabled={loading}>
          {loading ? <Loader2 size={17} className="animate-spin" /> : <LogIn size={17} />} Google orqali kirish
        </button>
        {error && <p className="mt-3 text-sm text-bad" role="alert">{error}</p>}
      </div>
    </div>
  );
};
