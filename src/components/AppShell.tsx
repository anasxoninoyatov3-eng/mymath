import { Link, NavLink, Outlet } from 'react-router-dom';
import { LayoutGrid, PenTool, Timer, BookOpen, Trophy, User, Shield, LogIn, LogOut, Compass } from 'lucide-react';
import { googleLogout } from '@react-oauth/google';
import { useUserStore } from '@/userStore';

export function AppShell() {
  const { user, isAuthenticated, logout } = useUserStore();
  const links = [
    { to: '/practice', label: 'Amaliyot', icon: PenTool },
    { to: '/exam', label: 'Imtihon', icon: Timer },
    ...(isAuthenticated ? [
      { to: '/dashboard', label: 'Panel', icon: LayoutGrid },
      { to: '/courses', label: 'Nazariya', icon: BookOpen },
      { to: '/leaderboard', label: 'Reyting', icon: Trophy },
      { to: '/profile', label: 'Profil', icon: User },
    ] : []),
    ...(user?.email === 'dinoyatova21@gmail.com' ? [{ to: '/admin', label: 'Admin', icon: Shield }] : []),
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-rule bg-ink/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
          <Link to="/" className="flex items-center gap-2 font-extrabold tracking-tight">
            <Compass size={20} className="text-amber" /> <span className="hidden sm:inline">MyMath</span>
          </Link>
          <nav className="flex flex-1 items-center gap-1 overflow-x-auto" aria-label="Asosiy">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={({ isActive }) =>
                `flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-4 text-sm font-semibold ${isActive ? 'border-amber text-ivory' : 'border-transparent text-muted hover:text-ivory'}`}>
                <Icon size={15} /> {label}
              </NavLink>
            ))}
          </nav>
          {isAuthenticated ? (
            <button className="btn !py-1.5" onClick={() => { googleLogout(); logout(); }} aria-label="Hisobdan chiqish"><LogOut size={15} /></button>
          ) : (
            <Link to="/login" className="btn !py-1.5"><LogIn size={15} /> Kirish</Link>
          )}
        </div>
      </header>
      <main><Outlet /></main>
    </div>
  );
}
