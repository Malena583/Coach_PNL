import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import http from '../../api/http.js';
import FormField from '../../components/ui/FormField.jsx';
import { useAuth } from '../../context/useAuth.js';
import { profileSchema, toFieldErrors } from './authSchema.js';

const initialPasswordFields = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

function ProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? '');
  const [passwordFields, setPasswordFields] = useState(initialPasswordFields);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setName(user?.name ?? '');
  }, [user?.name]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setFieldErrors({});

    const values = { name, ...passwordFields };
    try {
      await profileSchema.validate(values, { abortEarly: false });
    } catch (validationError) {
      setFieldErrors(toFieldErrors(validationError));
      return;
    }

    const changingPassword = Boolean(passwordFields.currentPassword);
    setIsSaving(true);
    try {
      const { data } = await http.patch('/auth/me', values);
      updateUser(data.data);
      if (changingPassword) {
        await logout();
        navigate('/login', {
          replace: true,
          state: { notice: 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.' },
        });
        return;
      }

      setPasswordFields(initialPasswordFields);
      setNotice('Tu perfil se actualizó correctamente.');
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ??
          'No se pudo actualizar tu perfil. Inténtalo nuevamente.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-gold">
          Cuenta
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          Mi perfil
        </h1>
      </header>
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="mb-4 rounded-lg bg-soft p-4 text-sm text-primary" role="status">
          {notice}
        </p>
      )}
      <form
        className="space-y-6 rounded-xl border border-soft bg-white p-5 shadow-sm sm:p-8"
        onSubmit={handleSubmit}
        noValidate
      >
        <FormField
          id="profile-name"
          label="Nombre"
          autoComplete="name"
          maxLength={120}
          value={name}
          error={fieldErrors.name}
          onChange={(event) => setName(event.target.value)}
        />
        <FormField
          id="profile-email"
          label="Correo electrónico"
          type="email"
          value={user?.email ?? ''}
          readOnly
          className="bg-ivory"
        />
        <div>
          <label className="mb-1 block text-sm font-medium text-navy" htmlFor="profile-role">
            Rol
          </label>
          <input
            id="profile-role"
            className="w-full rounded-md border border-primary/30 bg-ivory px-3 py-2 text-navy"
            readOnly
            value={user?.role === 'ADMIN' ? 'Administrador' : 'Cliente'}
          />
        </div>
        <fieldset className="space-y-4 border-t border-soft pt-5">
          <legend className="px-1 font-serif text-xl font-semibold text-navy">
            Cambiar contraseña
          </legend>
          <p className="text-sm text-navy/70">
            La nueva contraseña debe tener al menos 12 caracteres. Al cambiarla,
            se cerrarán las sesiones activas en todos tus dispositivos.
          </p>
          <FormField
            id="profile-current-password"
            label="Contraseña actual"
            type="password"
            autoComplete="current-password"
            value={passwordFields.currentPassword}
            error={fieldErrors.currentPassword}
            onChange={(event) =>
              setPasswordFields((current) => ({
                ...current,
                currentPassword: event.target.value,
              }))
            }
          />
          <FormField
            id="profile-new-password"
            label="Nueva contraseña"
            type="password"
            autoComplete="new-password"
            value={passwordFields.newPassword}
            error={fieldErrors.newPassword}
            onChange={(event) =>
              setPasswordFields((current) => ({
                ...current,
                newPassword: event.target.value,
              }))
            }
          />
          <FormField
            id="profile-confirm-password"
            label="Confirmar nueva contraseña"
            type="password"
            autoComplete="new-password"
            value={passwordFields.confirmPassword}
            error={fieldErrors.confirmPassword}
            onChange={(event) =>
              setPasswordFields((current) => ({
                ...current,
                confirmPassword: event.target.value,
              }))
            }
          />
        </fieldset>
        <button
          className="rounded-md bg-primary px-5 py-2.5 font-medium text-white hover:bg-navy disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          disabled={isSaving}
        >
          {isSaving ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </form>
    </main>
  );
}

export default ProfilePage;
