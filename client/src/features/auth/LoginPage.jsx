import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import * as yup from 'yup';
import FormField from '../../components/ui/FormField.jsx';
import { useAuth } from '../../context/useAuth.js';
import { loginSchema, toFieldErrors } from './authSchema.js';

function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(location.state?.notice ?? '');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors({});
    setNotice('');
    setMessage('');
    setIsSubmitting(true);

    try {
      const credentials = await loginSchema.validate(values, { abortEarly: false });
      const user = await login(credentials);
      navigate(user.role === 'ADMIN' ? '/admin' : '/tecnicas', { replace: true });
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        setErrors(toFieldErrors(error));
      } else {
        setMessage(
          error.response?.data?.error?.message ??
            'No se pudo iniciar sesión. Inténtalo nuevamente.',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <section className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold text-navy">Iniciar sesión</h1>
        <p className="mt-2 text-sm text-navy/75">Accede a tu cuenta de Coach PNL.</p>
        {notice && (
          <p className="mt-4 rounded-md bg-soft p-3 text-sm text-primary" role="status">
            {notice}
          </p>
        )}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <FormField
            id="email"
            name="email"
            label="Correo electrónico"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            error={errors.email}
          />
          <FormField
            id="password"
            name="password"
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
          />
          {message && (
            <p className="text-sm text-red-700" role="alert">
              {message}
            </p>
          )}
          <button
            className="w-full rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-navy disabled:opacity-60"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
        <p className="mt-5 text-sm text-navy">
          ¿Aún no tienes cuenta?{' '}
          <Link className="font-medium text-primary underline" to="/register">
            Regístrate
          </Link>
        </p>
      </section>
    </main>
  );
}

export default LoginPage;
