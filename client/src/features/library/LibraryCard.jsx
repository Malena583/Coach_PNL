import { BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { routePaths } from '../../app/routeConfig.js';
import { getMockupImageUrl } from '../mockups/mockupImageUrl.js';
import { libraryTypeLabels } from './libraryLabels.js';

function LibraryCard({ item }) {
  return (
    <article className="overflow-hidden rounded-xl border border-soft bg-white shadow-sm transition hover:border-gold hover:shadow-md">
      <Link
        className="block"
        to={`${routePaths.publicLibrary}/${item.slug}`}
        aria-label={`Ver ficha: ${item.title}`}
      >
        {item.coverUrl ? (
          <img
            className="h-56 w-full bg-soft/40 object-contain"
            src={getMockupImageUrl(item.coverUrl, 'IMAGE', 900)}
            alt={`Portada de ${item.title}`}
            loading="lazy"
          />
        ) : (
          <div className="flex h-56 flex-col items-center justify-center gap-2 bg-soft/60 text-primary">
            <BookOpen size={42} aria-hidden="true" />
            <span className="text-sm font-medium">Sin portada</span>
          </div>
        )}
      </Link>
      <div className="p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold">
          {libraryTypeLabels[item.type]}
        </p>
        <h2 className="mt-2 font-serif text-xl font-semibold text-navy">
          {item.title}
        </h2>
        <p className="mt-2 text-sm text-navy/70">{item.authors}</p>
        <Link
          className="mt-4 inline-block font-medium text-primary underline underline-offset-4"
          to={`${routePaths.publicLibrary}/${item.slug}`}
        >
          Ver ficha
        </Link>
      </div>
    </article>
  );
}

export default LibraryCard;
