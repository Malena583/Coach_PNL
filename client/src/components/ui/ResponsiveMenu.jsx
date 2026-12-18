import { useState } from 'react';
import {
  CalendarDays,
  GraduationCap,
  Menu,
  MessagesSquare,
  UserRound,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { publicRoutes } from '../../app/routeConfig.js';
import { useAuth } from '../../context/useAuth.js';

function ResponsiveMenu() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav aria-label="Navegación principal" className="w-full">
      <div className="flex items-center justify-between md:hidden">
        <span className="font-medium text-navy">Secciones</span>
        <button
          type="button"
          className="rounded-md p-2 text-navy hover:bg-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          aria-expanded={isOpen}
          aria-controls="primary-navigation"
          aria-label={isOpen ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      <ul
        id="primary-navigation"
        className={`${isOpen ? 'flex' : 'hidden'} flex-col gap-1 py-2 md:flex md:flex-row md:flex-wrap md:justify-center md:gap-2`}
      >
        {publicRoutes.map(({ path, label, icon: Icon }) => (
          <li key={path}>
            <NavLink
              to={`/${path}`}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-soft font-medium text-primary'
                    : 'text-navy hover:bg-soft'
                }`
              }
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </NavLink>
          </li>
        ))}
        {user?.role === 'CLIENT' && (
          <li>
            <NavLink
              to="/mis-reservas"
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-soft font-medium text-primary'
                    : 'text-navy hover:bg-soft'
                }`
              }
            >
              <CalendarDays size={18} aria-hidden="true" />
              Mis reservas
            </NavLink>
          </li>
        )}
        {user?.role === 'CLIENT' && (
          <li>
            <NavLink
              to="/mis-cursos"
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-soft font-medium text-primary'
                    : 'text-navy hover:bg-soft'
                }`
              }
            >
              <GraduationCap size={18} aria-hidden="true" />
              Mis cursos
            </NavLink>
          </li>
        )}
        {user?.role === 'CLIENT' && (
          <li>
            <NavLink
              to="/mi-ficha"
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-soft font-medium text-primary'
                    : 'text-navy hover:bg-soft'
                }`
              }
            >
              <UserRound size={18} aria-hidden="true" />
              Mi ficha
            </NavLink>
          </li>
        )}
        {user?.role === 'CLIENT' && (
          <li>
            <NavLink
              to="/mi-perfil"
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-soft font-medium text-primary'
                    : 'text-navy hover:bg-soft'
                }`
              }
            >
              <UserRound size={18} aria-hidden="true" />
              Mi perfil
            </NavLink>
          </li>
        )}
        {user?.role === 'CLIENT' && (
          <li>
            <NavLink
              to="/mis-consultas"
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-soft font-medium text-primary'
                    : 'text-navy hover:bg-soft'
                }`
              }
            >
              <MessagesSquare size={18} aria-hidden="true" />
              Mis consultas
            </NavLink>
          </li>
        )}
      </ul>
    </nav>
  );
}

export default ResponsiveMenu;
