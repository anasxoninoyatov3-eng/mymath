import { Navigate, Outlet } from 'react-router-dom';
import { useUserStore } from '@/userStore';

export const RequireAuth = () =>
  useUserStore((s) => s.isAuthenticated) ? <Outlet /> : <Navigate to="/login" replace />;
