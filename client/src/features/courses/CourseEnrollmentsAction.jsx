import { useState } from 'react';
import { createPortal } from 'react-dom';
import http from '../../api/http.js';
import Modal from '../../components/ui/Modal.jsx';

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

function CourseEnrollmentsAction({ item }) {
  const [isOpen, setIsOpen] = useState(false);
  const [enrollments, setEnrollments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  async function openEnrollments() {
    setIsOpen(true);
    setEnrollments([]);
    setError('');
    setIsLoading(true);
    try {
      const { data } = await http.get(
        `/courses/admin/${item.id}/enrollments`,
      );
      setEnrollments(data.data);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudieron cargar las inscripciones.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <button
        className="rounded px-2 py-1 font-medium text-primary hover:bg-soft"
        type="button"
        disabled={isLoading || isOpen}
        onClick={openEnrollments}
      >
        Ver inscriptos
      </button>
      {isOpen &&
        createPortal(
          <Modal
            title={`Inscriptos: ${item.title}`}
            onClose={() => setIsOpen(false)}
          >
            <div className="space-y-4">
              {isLoading ? (
                <p className="text-center text-navy/70">Cargando inscriptos…</p>
              ) : error ? (
                <p className="text-sm text-red-700" role="alert">
                  {error}
                </p>
              ) : enrollments.length === 0 ? (
                <p className="text-center text-navy/70">
                  No hay inscripciones para este curso.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-soft/70 text-navy">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Nombre</th>
                        <th className="px-3 py-2 font-semibold">Email</th>
                        <th className="px-3 py-2 font-semibold">Fecha</th>
                        <th className="px-3 py-2 font-semibold">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-soft">
                      {enrollments.map((enrollment, index) => (
                        <tr key={`${enrollment.email}-${index}`}>
                          <td className="px-3 py-2 text-navy">
                            {enrollment.name}
                          </td>
                          <td className="px-3 py-2 text-navy">
                            {enrollment.email}
                          </td>
                          <td className="px-3 py-2 text-navy">
                            {dateFormatter.format(
                              new Date(enrollment.createdAt),
                            )}
                          </td>
                          <td className="px-3 py-2 text-navy">
                            {enrollment.status === 'ACTIVE'
                              ? 'Activa'
                              : 'Cancelada'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Modal>,
          document.body,
        )}
    </>
  );
}

export default CourseEnrollmentsAction;
