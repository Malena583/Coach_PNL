import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../../api/http.js';
import { routePaths } from '../../app/routeConfig.js';

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

function MyCoursesPage() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    http
      .get('/courses/me/enrollments')
      .then(({ data }) => {
        if (active) setItems(data.data);
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudieron cargar tus cursos.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          Inscripciones
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          Mis cursos
        </h1>
      </header>
      {isLoading ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          Cargando tus cursos…
        </p>
      ) : error ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-red-700" role="alert">
          {error}
        </p>
      ) : items.length === 0 ? (
        <section className="rounded-xl border border-soft bg-white p-8 text-center">
          <p className="text-navy/70">Todavía no tienes inscripciones activas.</p>
          <Link
            className="mt-4 inline-block font-medium text-primary underline"
            to={routePaths.publicCourses}
          >
            Ver cursos
          </Link>
        </section>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <article
              className="rounded-xl border border-soft bg-white p-5 shadow-sm"
              key={item.courseId}
            >
              <h2 className="font-serif text-xl font-semibold text-navy">
                {item.title}
              </h2>
              <p className="mt-3 text-sm text-navy/75">
                <span className="font-medium text-navy">Horario: </span>
                {item.schedule}
              </p>
              <p className="mt-2 text-sm text-navy/75">
                Inscripción del {dateFormatter.format(new Date(item.createdAt))}
              </p>
              <Link
                className="mt-4 inline-block font-medium text-primary underline"
                to={`${routePaths.publicCourses}/${item.slug}`}
              >
                Ver curso
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default MyCoursesPage;
