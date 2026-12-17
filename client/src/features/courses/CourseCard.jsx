import { Link } from 'react-router-dom';
import { routePaths } from '../../app/routeConfig.js';

function CourseCard({ item }) {
  return (
    <article className="flex flex-col rounded-xl border border-soft bg-white p-5 shadow-sm transition hover:border-gold hover:shadow-md">
      <h2 className="font-serif text-xl font-semibold text-navy">{item.title}</h2>
      <p className="mt-3 flex-1 leading-relaxed text-navy/75">{item.summary}</p>
      <p className="mt-4 text-sm text-navy/70">
        <span className="font-medium text-navy">Horario: </span>
        {item.schedule}
      </p>
      <Link
        className="mt-5 self-start font-medium text-primary underline underline-offset-4"
        to={`${routePaths.publicCourses}/${item.slug}`}
      >
        Ver curso
      </Link>
    </article>
  );
}

export default CourseCard;
