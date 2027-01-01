import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useUserStore } from '@/userStore';
import { AuthSheet, GoogleButton, TelegramButton } from '@/components/AuthSheet';

export const LoginPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loginWithEmail, syncGoogleUser } = useUserStore();
  const [params, setParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard');
  }, [isAuthenticated, navigate]);

  // arriving from the Telegram bot's link
  const tg = params.get('tg');
  useEffect(() => {
    if (!tg) return;
    setParams({}, { replace: true });
    fetch('/api/telegram', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tg }) })
      .then(async (res) => {
        const user = await res.json();
        if (!res.ok) throw new Error(user.error);
        syncGoogleUser({ sub: `tg${user.id}`, email: `tg${user.id}@telegram.user`, given_name: user.firstName, family_name: user.lastName });
      })
      .catch((e) => setError(`${e.message}. Botda /start bosib, yangi havola oling.`));
  }, [tg, setParams, syncGoogleUser]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = loginWithEmail(email, password);
    setError(result.success ? '' : result.message);
  };

  return (
    <AuthSheet title="Kirish">
      <form onSubmit={submit} className="space-y-3">
        <input className="field" type="email" required placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="field" type="password" required placeholder="Parol" aria-label="Parol" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="text-sm text-bad" role="alert">{error}</p>}
        <button className="btn btn-primary w-full !py-3">Kirish</button>
      </form>
      <GoogleButton />
      <TelegramButton />
      <p className="text-center text-sm text-muted">Hisobingiz yo'qmi? <Link to="/register" className="font-bold text-brand">Ro'yxatdan o'ting</Link></p>
    </AuthSheet>
  );
};
