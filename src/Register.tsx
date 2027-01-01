import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUserStore } from '@/userStore';
import { AuthSheet, GoogleButton, TelegramButton } from '@/components/AuthSheet';

const FIELDS = [
  { name: 'firstName', type: 'text', label: 'Ism', required: true },
  { name: 'lastName', type: 'text', label: 'Familiya (ixtiyoriy)', required: false },
  { name: 'email', type: 'email', label: 'Email', required: true },
  { name: 'password', type: 'password', label: 'Parol', required: true },
  { name: 'confirm', type: 'password', label: 'Parolni takrorlang', required: true },
] as const;

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, registerWithEmail, sendVerificationCode, verifyEmailCode } = useUserStore();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirm: '' });
  const [step, setStep] = useState<'register' | 'verify'>('register');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  // registration signs the user in at once, so wait for the code step before leaving
  useEffect(() => {
    if (isAuthenticated && step === 'register') navigate('/dashboard');
  }, [isAuthenticated, step, navigate]);

  const register = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError('Parollar mos emas');
    setStep('verify');
    const result = registerWithEmail(form.email, form.password, form.firstName, form.lastName);
    if (!result.success) {
      setStep('register');
      return setError(result.message);
    }
    setError('');
    sendVerificationCode(form.email);
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    const result = verifyEmailCode(form.email, code);
    if (result.success) navigate('/dashboard');
    else setError(result.message);
  };

  if (step === 'verify') {
    return (
      <AuthSheet title="Emailni tasdiqlash">
        <p className="text-center text-sm text-muted">{form.email} uchun 6 xonali kodni kiriting.</p>
        <form onSubmit={verify} className="space-y-3">
          <input className="field text-center text-xl tracking-widest" inputMode="numeric" maxLength={6} required aria-label="Tasdiqlash kodi" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          {error && <p className="text-sm text-bad" role="alert">{error}</p>}
          <button className="btn btn-primary w-full !py-3">Tasdiqlash</button>
        </form>
        <button className="btn w-full" onClick={() => sendVerificationCode(form.email)}>Kodni qayta yuborish</button>
        <button className="w-full text-sm text-muted underline" onClick={() => navigate('/dashboard')}>Keyinroq tasdiqlayman</button>
      </AuthSheet>
    );
  }

  return (
    <AuthSheet title="Ro'yxatdan o'tish">
      <form onSubmit={register} className="space-y-3">
        {FIELDS.map((f) => (
          <input key={f.name} className="field" type={f.type} required={f.required} placeholder={f.label} aria-label={f.label}
            value={form[f.name]} onChange={(e) => setForm((v) => ({ ...v, [f.name]: e.target.value }))} />
        ))}
        {error && <p className="text-sm text-bad" role="alert">{error}</p>}
        <button className="btn btn-primary w-full !py-3">Hisob yaratish</button>
      </form>
      <GoogleButton />
      <TelegramButton />
      <p className="text-center text-sm text-muted">Hisobingiz bormi? <Link to="/login" className="font-bold text-brand">Kirish</Link></p>
    </AuthSheet>
  );
};
