import { Link, Outlet } from 'react-router-dom';
import ResponsiveMenu from '../components/ui/ResponsiveMenu.jsx';
import SessionControls from '../components/ui/SessionControls.jsx';
import { useAuth } from '../context/useAuth.js';

function PublicLayout() {
  const { status } = useAuth();

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-soft bg-white px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <Link className="font-serif text-xl font-semibold text-navy" to="/">
              Coach PNL
            </Link>
            {status !== 'loading' && <SessionControls />}
          </div>
          <ResponsiveMenu />
        </div>
      </header>
      <Outlet />
    </div>
  );
}

export default PublicLayout;
