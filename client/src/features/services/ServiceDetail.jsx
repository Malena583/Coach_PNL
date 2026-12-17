import { Link } from 'react-router-dom';
import { routePaths } from '../../app/routeConfig.js';
import ServiceAvailability from '../agenda/ServiceAvailability.jsx';

function ServiceDetail({ item }) {
  return (
    <article className="mt-8 space-y-5">
      <header className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-9">
        <h1 className="font-serif text-3xl font-semibold leading-tight text-navy sm:text-4xl">
          {item.title}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-navy/75">
          {item.summary}
        </p>
        <p className="mt-5 text-sm text-navy/70">
          Duración: {item.durationMinutes} minutos
        </p>
        <Link
          className="mt-6 inline-flex rounded-md bg-primary px-4 py-2.5 font-medium text-white hover:bg-navy"
          to={`${routePaths.publicAgenda}?serviceId=${encodeURIComponent(item.id)}`}
        >
          Ver turnos disponibles
        </Link>
      </header>
      <section className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-9">
        <h2 className="font-serif text-2xl font-semibold text-navy">
          Descripción
        </h2>
        <p className="mt-4 whitespace-pre-line leading-relaxed text-navy/80">
          {item.description}
        </p>
      </section>
      <ServiceAvailability service={item} />
    </article>
  );
}

export default ServiceDetail;
