import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Menu, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { adminRouteGroups } from '../../app/routeConfig.js';
import { lockScroll } from '../ui/scrollLock.js';

function AdminSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const trigger = triggerRef.current;
    const releaseScroll = lockScroll(document.body);
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      } else if (event.key === 'Tab') {
        const dialog = document.getElementById('admin-mobile-sidebar');
        const focusable = dialog?.querySelectorAll(
          'a[href], button:not([disabled])',
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const focusIsOutside = !dialog?.contains(document.activeElement);
        if (
          event.shiftKey &&
          (document.activeElement === first || focusIsOutside)
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last || focusIsOutside)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    document
      .querySelector('#admin-mobile-sidebar button[aria-label="Cerrar navegación"]')
      ?.focus();
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      releaseScroll();
      if (trigger?.isConnected) trigger.focus();
    };
  }, [isOpen]);

  function closeDrawer() {
    setIsOpen(false);
  }

  const sidebar = (
    <aside
      className="flex h-full w-72 flex-col bg-navy text-white"
      aria-label="Panel de administración"
    >
      <div className="flex items-center justify-between border-b border-white/15 px-5 py-5">
        <Link
          to="/admin"
          className="font-serif text-xl font-semibold tracking-wide"
          onClick={closeDrawer}
        >
          Coach PNL
        </Link>
        <button
          className="rounded p-2 text-white hover:bg-white/10 md:hidden"
          type="button"
          aria-label="Cerrar navegación"
          onClick={closeDrawer}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Navegación admin">
        {adminRouteGroups.map((group) => (
          <section className="mb-6" key={group.label}>
            <h2 className="px-3 pb-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/55">
              {group.label}
            </h2>
            <ul className="space-y-1">
              {group.routes.map(({ path, label, icon: Icon }) => (
                <li key={path}>
                  <NavLink
                    to={path}
                    end={path === '/admin'}
                    onClick={closeDrawer}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-md border-l-4 px-3 py-2.5 text-sm transition-colors ${
                        isActive
                          ? 'border-gold bg-white/10 font-medium text-gold'
                          : 'border-transparent text-white/85 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon size={18} aria-hidden="true" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <div className="border-t border-white/15 p-4">
        <Link
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-white/85 hover:bg-white/10 hover:text-white"
          to="/"
          onClick={closeDrawer}
        >
          <ExternalLink size={17} aria-hidden="true" />
          Ver sitio público
        </Link>
      </div>
    </aside>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="rounded-md p-2 text-navy hover:bg-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary md:hidden"
        aria-label="Abrir navegación de administración"
        aria-expanded={isOpen}
        aria-controls="admin-mobile-sidebar"
        onClick={() => setIsOpen(true)}
      >
        <Menu aria-hidden="true" />
      </button>
      <div className="hidden h-full md:block">{sidebar}</div>
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 h-full w-full bg-navy/60"
            aria-label="Cerrar navegación"
            onClick={closeDrawer}
          />
          <div
            id="admin-mobile-sidebar"
            className="relative h-full w-fit shadow-xl"
            role="dialog"
            aria-modal="true"
            aria-label="Navegación de administración"
          >
            {sidebar}
          </div>
        </div>
      )}
    </>
  );
}

export default AdminSidebar;
