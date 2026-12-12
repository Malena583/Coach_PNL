import { Link, useNavigate } from 'react-router-dom';
import { adminProfileRoute } from '../../app/routeConfig.js';
import { useAuth } from '../../context/useAuth.js';

function AdminUserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    const revoked = await logout();
    navigate('/login', {
      replace: true,
      state: {
        notice: revoked
          ? 'Has cerrado sesión.'
          : 'La sesión se cerró en este dispositivo, pero no se pudo confirmar su revocación en el servidor.',
      },
    });
  }

  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-md px-2 py-1.5 hover:bg-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
        <span className="hidden text-right sm:block">
          <span className="block text-sm font-medium text-navy">{user.name}</span>
          <span className="block text-xs text-navy/60">Administrador</span>
        </span>
        <span
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-soft font-semibold text-primary"
        >
          {user.name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="sr-only">Abrir menú de usuario</span>
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-56 rounded-lg border border-soft bg-white p-2 shadow-lg">
        <p className="px-3 py-2 text-sm font-medium text-navy sm:hidden">{user.name}</p>
        <Link
          className="block rounded-md px-3 py-2 text-sm text-navy hover:bg-soft"
          to={adminProfileRoute.path}
        >
          Mi perfil
        </Link>
        <button
          className="w-full rounded-md px-3 py-2 text-left text-sm text-navy hover:bg-soft"
          type="button"
          onClick={handleLogout}
        >
          Cerrar sesión
        </button>
      </div>
    </details>
  );
}

export default AdminUserMenu;
