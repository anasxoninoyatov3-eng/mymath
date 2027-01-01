import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { RequireAuth } from '@/components/RequireAuth';
import { HomePage } from '@/pages/HomePage';

const PracticePage = lazy(() => import('@/pages/PracticePage').then((m) => ({ default: m.PracticePage })));
const ExamPage = lazy(() => import('@/components/exam/ExamFullscreenEngine').then((m) => ({ default: m.ExamFullscreenEngine })));
const LoginPage = lazy(() => import('@/Login').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/Register').then((m) => ({ default: m.RegisterPage })));
const DashboardPage = lazy(() => import('@/Dashboard').then((m) => ({ default: m.DashboardPage })));
const GroupPage = lazy(() => import('@/Group').then((m) => ({ default: m.GroupPage })));
const LevelPage = lazy(() => import('@/Level').then((m) => ({ default: m.LevelPage })));
const CoursesPage = lazy(() => import('@/Courses').then((m) => ({ default: m.CoursesPage })));
const LeaderboardPage = lazy(() => import('@/Leaderboard').then((m) => ({ default: m.LeaderboardPage })));
const ProfilePage = lazy(() => import('@/Profile').then((m) => ({ default: m.ProfilePage })));
const AdminPanel = lazy(() => import('@/AdminPanel').then((m) => ({ default: m.AdminPanel })));

export const App = () => {

  return (
    <BrowserRouter>
      <Suspense fallback={<div className="grid h-screen place-items-center"><Loader2 className="animate-spin text-brand" /></div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route element={<AppShell />}>
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/exam" element={<ExamPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/ai-tutor" element={<Navigate to="/practice" replace />} />
            <Route element={<RequireAuth />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/group" element={<GroupPage />} />
              <Route path="/level" element={<LevelPage />} />
              <Route path="/courses" element={<CoursesPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/admin" element={<AdminPanel />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};
