import { Link, NavLink, Outlet } from 'react-router-dom';
import { LayoutGrid, PenTool, Timer, BookOpen, Trophy, User, Shield, LogIn, LogOut, Users } from 'lucide-react';
import { googleLogout } from '@react-oauth/google';
import { useUserStore } from '@/userStore';
import { LogoMark } from '@/components/Logo';

export function AppShell() {
  const { user, isAuthenticated, logout } = useUserStore();
  const links = [
    ...(isAuthenticated ? [{ to: '/dashboard', label: 'O‘rganish', icon: LayoutGrid }, { to: '/group', label: 'Guruhim', icon: Users }] : []),
    { to: '/practice', label: 'Amaliyot', icon: PenTool },
    { to: '/exam', label: 'Imtihon', icon: Timer },
    ...(isAuthenticated ? [
      { to: '/courses', label: 'Nazariya', icon: BookOpen },
      { to: '/leaderboard', label: 'Reyting', icon: Trophy },
      { to: '/profile', label: 'Profil', icon: User },
    ] : []),
    ...(user?.email === 'dinoyatova21@gmail.com' ? [{ to: '/admin', label: 'Admin', icon: Shield }] : []),
  ];

  const signOut = () => { googleLogout(); logout(); };
  const brand = (
    <Link to="/" className="flex items-center gap-2.5">
      <LogoMark /> <span className="hidden font-display text-lg font-bold sm:inline">MyMath</span>
    </Link>
  );
  const account = isAuthenticated ? (
    <button className="btn !py-1.5" onClick={signOut} aria-label="Hisobdan chiqish"><LogOut size={15} /><span className="hidden lg:inline">Chiqish</span></button>
  ) : (
    <Link to="/login" className="btn !py-1.5"><LogIn size={15} /> Kirish</Link>
  );
  const nav = links.map(({ to, label, icon: Icon }) => (
    <NavLink key={to} to={to} className={({ isActive }) =>
      `flex shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-sm font-bold lg:h-12 lg:gap-3 lg:text-[15px] ${isActive ? 'border-indigo-100 bg-brand-soft text-brand' : 'border-transparent text-muted hover:bg-tint hover:text-fg'}`}>
      <Icon className="h-4 w-4 lg:h-[22px] lg:w-[22px]" strokeWidth={2.25} /> {label}
    </NavLink>
  ));

  // wide screens get a side menu, narrow ones a top bar
  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-line bg-surface p-4 lg:flex">
        <div className="mb-8 px-1">{brand}</div>
        <nav className="flex flex-1 flex-col gap-1.5 overflow-y-auto" aria-label="Asosiy">{nav}</nav>
        {account}
      </aside>
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-lg lg:hidden">
        <div className="flex h-18 items-center gap-3 px-4">
          {brand}
          <nav className="flex flex-1 items-center gap-1 overflow-x-auto" aria-label="Asosiy">{nav}</nav>
          {account}
        </div>
      </header>
      <main><Outlet /></main>
    </div>
  );
}
