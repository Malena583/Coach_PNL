import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';

function RequireClient() {
  const { user, status } = useAuth();

  if (status === 'loading') {
    return <p className="p-8 text-center text-navy">Verificando sesión…</p>;
  }

  if (user?.role !== 'CLIENT') {
    return <Navigate to={user ? '/tecnicas' : '/login'} replace />;
  }

  return <div key={user.id}><Outlet /></div>;
}

export default RequireClient;
