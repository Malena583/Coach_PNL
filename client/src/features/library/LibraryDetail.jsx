import { Link } from 'react-router-dom';
import { routePaths } from '../../app/routeConfig.js';
import { getMockupImageUrl } from '../mockups/mockupImageUrl.js';
import { libraryTypeLabels } from './libraryLabels.js';

function LibraryDetail({ item }) {
  return (
    <article className="mt-8 overflow-hidden rounded-xl border border-soft bg-white shadow-sm">
      {item.coverUrl ? (
        <div className="bg-soft/40 p-4 sm:p-8">
          <img
            className="mx-auto max-h-[65vh] w-full object-contain"
            src={getMockupImageUrl(item.coverUrl, 'IMAGE', 1400)}
            alt={`Portada de ${item.title}`}
          />
        </div>
      ) : (
        <div className="flex min-h-48 items-center justify-center bg-soft/60 text-sm font-medium text-primary">
          Sin portada
        </div>
      )}
      <div className="p-6 sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-gold">
          {libraryTypeLabels[item.type]}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          {item.title}
        </h1>
        <p className="mt-3 text-navy/75">{item.authors}</p>
        <dl className="mt-6 grid gap-4 border-y border-soft py-5 sm:grid-cols-2">
          {item.year && <Metadata label="Año" value={item.year} />}
          {item.publisher && (
            <Metadata label="Editorial" value={item.publisher} />
          )}
          {item.edition && (
            <Metadata label="Edición" value={item.edition} />
          )}
        </dl>
        <section className="mt-6">
          <h2 className="font-serif text-xl font-semibold text-navy">Resumen</h2>
          <p className="mt-3 whitespace-pre-line leading-relaxed text-navy/80">
            {item.summary}
          </p>
        </section>
        {item.rightsStatus === 'RESERVED' && (
          <p className="mt-5 rounded-lg border border-gold/40 bg-soft/60 p-4 text-sm leading-relaxed text-navy">
            Material con derechos reservados. Esta ficha es un resumen; para
            leer la obra completa usa la fuente original.
          </p>
        )}
        {item.rightsStatus === 'FREE_DISTRIBUTION' && (
          <p className="mt-5 rounded-lg border border-primary/20 bg-soft/60 p-4 text-sm text-navy">
            Distribución libre según su fuente.
          </p>
        )}
        {item.techniques?.length > 0 && (
          <section className="mt-7 border-t border-soft pt-5">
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
        {item.externalUrl && (
          <a
            className="mt-7 inline-flex rounded-md bg-primary px-4 py-2.5 font-medium text-white hover:bg-navy"
            href={item.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver fuente
          </a>
        )}
      </div>
    </article>
  );
}

function Metadata({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-navy/60">{label}</dt>
      <dd className="mt-1 font-medium text-navy">{value}</dd>
    </div>
  );
}

export default LibraryDetail;
