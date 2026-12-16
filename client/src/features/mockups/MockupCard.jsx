import { Link } from 'react-router-dom';
import { getMockupImageUrl } from './mockupImageUrl.js';

function MockupCard({ item, config }) {
  return (
    <article className="overflow-hidden rounded-xl border border-soft bg-white shadow-sm transition hover:border-gold hover:shadow-md">
      <Link
        className="block bg-soft/40"
        to={`${config.publicPath}/${item.slug}`}
        aria-label={`Ver maqueta: ${item.title}`}
      >
        <img
          className="h-56 w-full object-contain"
          src={getMockupImageUrl(item.imageUrl, item.type, 900)}
          alt={item.title}
          loading="lazy"
        />
      </Link>
      <div className="p-5">
        <h2 className="font-serif text-xl font-semibold text-navy">
          {item.title}
        </h2>
        <p className="mt-2 line-clamp-3 leading-relaxed text-navy/75">
          {item.description}
        </p>
        <Link
          className="mt-4 inline-block font-medium text-primary underline underline-offset-4"
          to={`${config.publicPath}/${item.slug}`}
        >
          Ver maqueta
        </Link>
      </div>
    </article>
  );
}

export default MockupCard;
