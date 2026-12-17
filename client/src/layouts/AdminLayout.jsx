import { Outlet } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar.jsx';
import AdminUserMenu from '../components/admin/AdminUserMenu.jsx';

function AdminLayout() {
  return (
    <div className="min-h-screen bg-ivory md:flex">
      <div className="sticky top-0 hidden h-screen md:block md:w-72 md:shrink-0">
        <AdminSidebar />
      </div>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-soft bg-white px-4 shadow-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <AdminSidebar />
            </div>
            <span className="font-serif text-lg font-semibold text-navy sm:text-xl">
              Coach PNL
            </span>
          </div>
          <AdminUserMenu />
        </header>
        <main className="min-h-[calc(100vh-4rem)] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
