import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ivory px-4 py-16">
      <section className="max-w-lg rounded-xl border border-soft bg-white p-8 text-center shadow-sm">
        <p className="font-serif text-5xl font-semibold text-gold">404</p>
        <h1 className="mt-3 font-serif text-2xl font-semibold text-navy">
          Página no encontrada
        </h1>
        <p className="mt-3 text-navy/70">La dirección puede haber cambiado o no existir.</p>
        <Link
          className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-navy"
          to="/"
        >
          Volver al inicio
        </Link>
      </section>
    </main>
  );
}

export default NotFoundPage;
