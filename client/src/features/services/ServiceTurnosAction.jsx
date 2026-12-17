import { Link } from 'react-router-dom';
import { routePaths } from '../../app/routeConfig.js';

function ServiceTurnosAction({ item }) {
  return (
    <Link
      className="rounded px-2 py-1 font-medium text-primary hover:bg-soft"
      to={`${routePaths.adminAgenda}?serviceId=${encodeURIComponent(item.id)}`}
    >
      Turnos
    </Link>
  );
}

export default ServiceTurnosAction;
