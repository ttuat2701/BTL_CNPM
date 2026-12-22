import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FullPageLoader } from './StateBlocks';

export function RequireAuth({ children }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <FullPageLoader />;
  if (!user) {
    const target = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(target)}`} replace />;
  }
  return children;
}

export function AdminRoute({ children }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <FullPageLoader label="Đang xác thực quyền quản trị..." />;
  if (!user || user.role !== 'admin') {
    const target = `${location.pathname}${location.search}`;
    const denied = user && user.role !== 'admin' ? '&denied=1' : '';
    return <Navigate to={`/login?redirect=${encodeURIComponent(target)}${denied}`} replace />;
  }
  return children;
}
