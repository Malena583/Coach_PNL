import { Link } from 'react-router-dom';
import { routePaths } from '../../app/routeConfig.js';
import { getMockupImageUrl } from './mockupImageUrl.js';

function MockupDetail({ item }) {
  return (
    <article className="mt-8 overflow-hidden rounded-xl border border-soft bg-white shadow-sm">
      <div className="bg-soft/40 p-4 sm:p-8">
        <img
          className="mx-auto max-h-[75vh] w-full object-contain"
          src={getMockupImageUrl(item.imageUrl, item.type, 1600)}
          alt={item.title}
        />
      </div>
      <div className="p-6 sm:p-9">
        <h1 className="font-serif text-3xl font-semibold text-navy sm:text-4xl">
          {item.title}
        </h1>
        <p className="mt-4 whitespace-pre-line leading-relaxed text-navy/80">
          {item.description}
        </p>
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
      </div>
    </article>
  );
}

export default MockupDetail;
