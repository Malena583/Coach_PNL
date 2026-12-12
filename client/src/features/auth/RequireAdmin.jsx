import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';

function RequireAdmin() {
  const { user, status } = useAuth();

  if (status === 'loading') {
    return <p className="p-8 text-center text-navy">Verificando sesión…</p>;
  }

  if (user?.role !== 'ADMIN') {
    return <Navigate to={user ? '/tecnicas' : '/login'} replace />;
  }

  return <div key={user.id}><Outlet /></div>;
}

export default RequireAdmin;
