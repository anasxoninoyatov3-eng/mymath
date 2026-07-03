import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/Button';
import { Card, CardContent } from '@/Card';
import { Input } from '@/Input';
import { Loader2, Mail, Lock, User, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useUserStore } from '@/userStore';
import { useGoogleLogin } from '@react-oauth/google';
import { motion } from 'framer-motion';

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

type Step = 'register' | 'verify';

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { 
    isAuthenticated, 
    registerWithEmail, 
    sendVerificationCode, 
    verifyEmailCode,
    syncGoogleUser 
  } = useUserStore();
  const [step, setStep] = useState<Step>('register');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const onGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setIsGoogleLoading(true);
      try {
        const userInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        }).then(res => res.json());

        syncGoogleUser(userInfo);
        navigate('/dashboard');
      } catch (err) {
        console.error("Auth Exception", err);
        setError('Google bilan kirishda xatolik');
      } finally {
        setIsGoogleLoading(false);
      }
    },
  });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Parollar mos emas');
      return;
    }

    setIsLoading(true);

    const result = registerWithEmail(email, password, firstName, lastName);
    if (!result.success) {
      setError(result.message);
    } else {
      sendVerificationCode(email);
      setStep('verify');
    }

    setIsLoading(false);
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const result = verifyEmailCode(email, code);
    if (!result.success) {
      setError(result.message);
    } else {
      navigate('/dashboard');
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-[400px]"
      >
        <div className="text-center mb-10 space-y-4">
          <div className="h-16 w-16 rounded-2xl bg-indigo-600 mx-auto flex items-center justify-center text-white font-black text-3xl shadow-xl shadow-indigo-200 dark:shadow-none">M</div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">MyMath AI</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium text-lg leading-tight">
            {step === 'register' ? 'Yangi hisob yaratish' : 'Emailni tasdiqlash'}
          </p>
        </div>

        <Card className="border border-slate-200 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden bg-white dark:bg-slate-900">
          <CardContent className="p-10 space-y-6">
            {step === 'register' ? (
              <>
                <div className="space-y-2 text-center">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Ro'yxatdan o'tish</h2>
                </div>

                <form onSubmit={handleRegister} className="space-y-4">
                  <Input
                    type="text"
                    placeholder="Ism"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    icon={<User className="h-5 w-5 text-slate-400" />}
                    required
                    className="h-14"
                  />

                  <Input
                    type="text"
                    placeholder="Familiya (ixtiyoriy)"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    icon={<User className="h-5 w-5 text-slate-400" />}
                    className="h-14"
                  />

                  <Input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    icon={<Mail className="h-5 w-5 text-slate-400" />}
                    required
                    className="h-14"
                  />

                  <Input
                    type="password"
                    placeholder="Parol"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    icon={<Lock className="h-5 w-5 text-slate-400" />}
                    required
                    className="h-14"
                  />

                  <Input
                    type="password"
                    placeholder="Parolni takrorlang"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    icon={<Lock className="h-5 w-5 text-slate-400" />}
                    required
                    className="h-14"
                  />

                  {error && (
                    <div className="text-red-600 text-sm font-medium text-center">{error}</div>
                  )}

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-100 dark:shadow-none transition-all font-bold text-lg flex items-center justify-center gap-2"
                  >
                    {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : null}
                    {isLoading ? 'Yaratilmoqda...' : 'Hisob yaratish'}
                  </Button>
                </form>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white dark:bg-slate-900 text-slate-400 font-bold">yoki</span>
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={() => onGoogleLogin()}
                  disabled={isGoogleLoading}
                  className="w-full h-14 rounded-2xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 shadow-lg transition-all font-bold text-lg flex items-center justify-center gap-4"
                >
                  {isGoogleLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <GoogleIcon />}
                  {isGoogleLoading ? 'Ulanmoqda...' : 'Google orqali kirish'}
                </Button>

                <div className="text-center pt-4">
                  <p className="text-slate-500 dark:text-slate-400 font-medium">
                    Hisobingiz bormi?{' '}
                    <Link to="/login" className="text-indigo-600 font-bold hover:text-indigo-700 transition-colors">
                      Kirish <ArrowLeft className="h-4 w-4 inline-block ml-1 rotate-180" />
                    </Link>
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="text-center space-y-2">
                  <div className="h-16 w-16 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="h-8 w-8 text-indigo-600" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Emailni tasdiqlash</h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">
                    {email} ga yuborilgan 6 xonali kodni kiriting
                  </p>
                </div>

                <form onSubmit={handleVerify} className="space-y-4">
                  <Input
                    type="text"
                    placeholder="Tasdiqlash kodi"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    maxLength={6}
                    className="h-14 text-center text-2xl tracking-widest"
                    required
                  />

                  {error && (
                    <div className="text-red-600 text-sm font-medium text-center">{error}</div>
                  )}

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-100 dark:shadow-none transition-all font-bold text-lg flex items-center justify-center gap-2"
                  >
                    {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : null}
                    {isLoading ? 'Tasdiqlanmoqda...' : 'Tasdiqlash'}
                  </Button>
                </form>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => sendVerificationCode(email)}
                  className="w-full text-indigo-600 hover:text-indigo-700"
                >
                  Kodni qayta yuborish
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep('register')}
                  className="w-full text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
                >
                  Orqaga
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};
