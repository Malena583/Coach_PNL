import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';

function SessionControls() {
  const { user, status, logout } = useAuth();
  const navigate = useNavigate();

  if (status === 'loading') {
    return null;
  }

  if (!user) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <Link className="font-medium text-primary underline" to="/login">
          Ingresar
        </Link>
        <Link className="font-medium text-primary underline" to="/register">
          Registro
        </Link>
      </div>
    );
  }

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
    <div className="flex flex-col items-end gap-1">
      <button
        className="text-sm font-medium text-primary underline"
        type="button"
        onClick={handleLogout}
      >
        Cerrar sesión
      </button>
      {user.role === 'ADMIN' && (
        <Link className="text-sm font-medium text-primary underline" to="/admin">
          Volver al panel
        </Link>
      )}
    </div>
  );
}

export default SessionControls;
