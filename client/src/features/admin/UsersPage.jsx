import { useCallback, useEffect, useState } from 'react';
import http from '../../api/http.js';
import FormField from '../../components/ui/FormField.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { useAuth } from '../../context/useAuth.js';

const pageSize = 20;
const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

function UsersPage() {
  const { user: currentUser } = useAuth();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAction, setSelectedAction] = useState(null);
  const [selectedRole, setSelectedRole] = useState('CLIENT');
  const [isSaving, setIsSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setError('');
    const params = { page, limit: pageSize, search };
    if (role) params.role = role;
    const { data } = await http.get('/users/admin', { params });
    setItems(data.data);
    setTotal(data.meta.total);
  }, [page, role, search]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    loadUsers()
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error?.message ??
              'No se pudieron cargar los usuarios.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadUsers]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function openRoleAction(user) {
    setSelectedRole(user.role === 'ADMIN' ? 'CLIENT' : 'ADMIN');
    setSelectedAction({ user, type: 'role' });
  }

  function openStatusAction(user) {
    setSelectedAction({ user, type: 'status', value: !user.isActive });
  }

  async function confirmAction(event) {
    event.preventDefault();
    if (!selectedAction) return;
    setIsSaving(true);
    setError('');
    try {
      const { user, type, value } = selectedAction;
      if (type === 'role') {
        await http.patch(`/users/admin/${user.id}/role`, { role: selectedRole });
      } else {
        await http.patch(`/users/admin/${user.id}/status`, { isActive: value });
      }
      setSelectedAction(null);
      await loadUsers();
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo actualizar el usuario.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <section>
      <header className="mb-6">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          Administración
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">Usuarios</h1>
      </header>
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      <form
        className="mb-5 grid gap-3 rounded-xl border border-soft bg-white p-4 sm:grid-cols-[1fr_auto_auto]"
        onSubmit={applySearch}
      >
        <FormField
          id="user-search"
          label="Buscar por nombre o correo"
          value={searchInput}
          maxLength={100}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <div>
          <label className="mb-1 block text-sm font-medium text-navy" htmlFor="user-role-filter">
            Rol
          </label>
          <select
            id="user-role-filter"
            className="w-full rounded-md border border-primary/30 bg-white px-3 py-2 text-navy"
            value={role}
            onChange={(event) => {
              setPage(1);
              setRole(event.target.value);
            }}
          >
            <option value="">Todos</option>
            <option value="CLIENT">Cliente</option>
            <option value="ADMIN">Administrador</option>
          </select>
        </div>
        <button
          className="self-end rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-navy"
          type="submit"
        >
          Buscar
        </button>
      </form>

      {isLoading ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          Cargando usuarios…
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-soft bg-white p-8 text-center text-navy/70">
          No se encontraron usuarios.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-soft bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-soft/70 text-navy">
              <tr>
                <th className="px-4 py-3 font-semibold">Nombre</th>
                <th className="px-4 py-3 font-semibold">Correo</th>
                <th className="px-4 py-3 font-semibold">Rol</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold">Alta</th>
                <th className="px-4 py-3 font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-soft">
              {items.map((user) => (
                <tr key={user.id}>
                  <td className="px-4 py-3 text-navy">{user.name}</td>
                  <td className="px-4 py-3 text-navy">{user.email}</td>
                  <td className="px-4 py-3 text-navy">
                    {user.role === 'ADMIN' ? 'Administrador' : 'Cliente'}
                  </td>
                  <td className="px-4 py-3 text-navy">
                    {user.isActive ? 'Activo' : 'Desactivado'}
                  </td>
                  <td className="px-4 py-3 text-navy">
                    {dateFormatter.format(new Date(user.createdAt))}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        className="rounded px-2 py-1 font-medium text-primary hover:bg-soft disabled:opacity-40"
                        type="button"
                        disabled={user.id === currentUser?.id}
                        onClick={() => openRoleAction(user)}
                      >
                        Cambiar rol
                      </button>
                      <button
                        className="rounded px-2 py-1 font-medium text-primary hover:bg-soft"
                        type="button"
                        disabled={user.id === currentUser?.id && user.isActive}
                        onClick={() => openStatusAction(user)}
                      >
                        {user.isActive ? 'Desactivar' : 'Reactivar'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && total > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-navy">
          <span>
            {total} usuarios · página {page} de {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              className="rounded border border-primary/25 px-3 py-1.5 hover:bg-soft disabled:opacity-40"
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Anterior
            </button>
            <button
              className="rounded border border-primary/25 px-3 py-1.5 hover:bg-soft disabled:opacity-40"
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Siguiente
            </button>
          </div>
        </div>
      )}

      {selectedAction && (
        <Modal
          title={selectedAction.type === 'role' ? 'Cambiar rol' : 'Cambiar estado'}
          onClose={() => setSelectedAction(null)}
          closeDisabled={isSaving}
          backdropCloseDisabled={isSaving}
        >
          <form className="space-y-5" onSubmit={confirmAction}>
            <p className="text-navy/80">
              {selectedAction.type === 'role'
                ? `¿Cambiar el rol de ${selectedAction.user.name}?`
                : `¿${selectedAction.value ? 'Reactivar' : 'Desactivar'} la cuenta de ${selectedAction.user.name}?`}
            </p>
            {selectedAction.type === 'role' && (
              <div>
                <label className="mb-1 block text-sm font-medium text-navy" htmlFor="selected-user-role">
                  Nuevo rol
                </label>
                <select
                  id="selected-user-role"
                  className="w-full rounded-md border border-primary/30 bg-white px-3 py-2 text-navy"
                  value={selectedRole}
                  onChange={(event) => setSelectedRole(event.target.value)}
                >
                  <option value="CLIENT">Cliente</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </div>
            )}
            <div className="flex justify-end gap-3">
              <button
                className="rounded-md border border-primary/30 px-4 py-2 text-navy"
                type="button"
                disabled={isSaving}
                onClick={() => setSelectedAction(null)}
              >
                Cancelar
              </button>
              <button
                className="rounded-md bg-primary px-4 py-2 font-medium text-white disabled:opacity-60"
                type="submit"
                disabled={isSaving}
              >
                {isSaving ? 'Guardando…' : 'Confirmar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}

export default UsersPage;
