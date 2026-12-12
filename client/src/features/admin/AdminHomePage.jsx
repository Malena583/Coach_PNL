import { Link } from 'react-router-dom';
import { allAdminSections } from '../../app/routeConfig.js';

function AdminHomePage() {
  return (
    <section>
      <div className="mb-8">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          Panel de administración
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          Inicio
        </h1>
        <p className="mt-3 max-w-2xl text-navy/70">
          Accede a las secciones para gestionar el sitio.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {allAdminSections.map(({ path, label, icon: Icon }) => (
          <Link
            className="group flex min-h-28 items-center gap-4 rounded-xl border border-soft bg-white p-5 shadow-sm transition hover:border-gold hover:shadow-md"
            key={path}
            to={path}
          >
            <span className="rounded-lg bg-soft p-3 text-primary transition group-hover:bg-navy group-hover:text-white">
              <Icon size={22} aria-hidden="true" />
            </span>
            <span className="font-medium text-navy">{label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default AdminHomePage;
