import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import http from '../../api/http.js';
import { routePaths } from '../../app/routeConfig.js';
import { useAuth } from '../../context/useAuth.js';

function CourseDetail({ item }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [enrollmentState, setEnrollmentState] = useState({
    ownerId: null,
    isEnrolled: false,
  });
  const [isLoading, setIsLoading] = useState(user?.role === 'CLIENT');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isEnrolled =
    enrollmentState.ownerId === user?.id && enrollmentState.isEnrolled;
  const isEnrollmentLoading =
    user?.role === 'CLIENT' &&
    (enrollmentState.ownerId !== user.id || isLoading);

  useEffect(() => {
    if (user?.role !== 'CLIENT') {
      setEnrollmentState({ ownerId: null, isEnrolled: false });
      setIsLoading(false);
      return undefined;
    }

    let active = true;
    setEnrollmentState({ ownerId: user.id, isEnrolled: false });
    setIsLoading(true);
    setError('');
    http
      .get('/courses/me/enrollments')
      .then(({ data }) => {
        if (active) {
          setEnrollmentState({
            ownerId: user.id,
            isEnrolled: data.data.some(
              (enrollment) => enrollment.courseId === item.id,
            ),
          });
        }
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudo consultar tu inscripción.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [item.id, user?.id, user?.role]);

  async function enroll() {
    if (!user) {
      navigate('/login', {
        state: { returnTo: location.pathname },
      });
      return;
    }
    if (user.role !== 'CLIENT' || isSubmitting) return;

    setIsSubmitting(true);
    setError('');
    setNotice('');
    try {
      await http.post(`/courses/me/enrollments/${item.id}`);
      setEnrollmentState({ ownerId: user.id, isEnrolled: true });
      setNotice('Te inscribiste al curso.');
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo completar la inscripción.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function cancelEnrollment() {
    if (!window.confirm('¿Cancelar tu inscripción a este curso?')) return;
    setIsSubmitting(true);
    setError('');
    setNotice('');
    try {
      await http.delete(`/courses/me/enrollments/${item.id}`);
      setEnrollmentState({ ownerId: user.id, isEnrolled: false });
      setNotice('Cancelaste tu inscripción.');
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo cancelar la inscripción.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <article className="mt-8 space-y-5">
      <header className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-9">
        <h1 className="font-serif text-3xl font-semibold leading-tight text-navy sm:text-4xl">
          {item.title}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-navy/75">
          {item.summary}
        </p>
        <p className="mt-5 rounded-lg bg-soft/60 p-4 text-navy/80">
          <span className="font-semibold text-navy">Horario: </span>
          {item.schedule}
        </p>
        {item.techniques?.length > 0 && (
          <section className="mt-5">
            <h2 className="font-serif text-xl font-semibold text-navy">
              Técnicas relacionadas
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {item.techniques.map((technique) => (
                <li key={technique.id}>
                  <Link
                    className="rounded-full bg-soft px-3 py-1 text-sm text-primary underline"
                    to={`${routePaths.publicTechniques}/${technique.slug}`}
                  >
                    {technique.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {user?.role === 'CLIENT' && (
          <div className="mt-6">
            {isEnrollmentLoading ? (
              <p className="text-sm text-navy/70" aria-live="polite">
                Consultando tu inscripción…
              </p>
            ) : isEnrolled ? (
              <button
                className="rounded-md border border-primary/30 px-4 py-2.5 font-medium text-navy hover:bg-soft disabled:opacity-50"
                type="button"
                disabled={isSubmitting}
                onClick={cancelEnrollment}
              >
                {isSubmitting ? 'Procesando…' : 'Cancelar mi inscripción'}
              </button>
            ) : (
              <button
                className="rounded-md bg-primary px-4 py-2.5 font-medium text-white hover:bg-navy disabled:opacity-50"
                type="button"
                disabled={isSubmitting}
                onClick={enroll}
              >
                {isSubmitting ? 'Inscribiendo…' : 'Inscribirme'}
              </button>
            )}
          </div>
        )}
        {!user && (
          <button
            className="mt-6 rounded-md bg-primary px-4 py-2.5 font-medium text-white hover:bg-navy"
            type="button"
            onClick={enroll}
          >
            Inscribirme
          </button>
        )}
        {error && (
          <p className="mt-4 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="mt-4 text-sm text-primary" role="status">
            {notice}
          </p>
        )}
      </header>
      <section className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-9">
        <h2 className="font-serif text-2xl font-semibold text-navy">
          Descripción
        </h2>
        <p className="mt-4 whitespace-pre-line leading-relaxed text-navy/80">
          {item.description}
        </p>
      </section>
    </article>
  );
}

export default CourseDetail;
