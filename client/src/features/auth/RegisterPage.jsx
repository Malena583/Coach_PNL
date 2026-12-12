import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as yup from 'yup';
import FormField from '../../components/ui/FormField.jsx';
import { useAuth } from '../../context/useAuth.js';
import { registerSchema, toFieldErrors } from './authSchema.js';

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    privacyAccepted: false,
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setIsSubmitting(true);

    try {
      const details = await registerSchema.validate(values, { abortEarly: false });
      await register(details);
      navigate('/login', {
        replace: true,
        state: { notice: 'Tu cuenta fue creada. Ya puedes iniciar sesión.' },
      });
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        setErrors(toFieldErrors(error));
      } else {
        setMessage(
          error.response?.data?.error?.message ??
            'No se pudo crear la cuenta. Inténtalo nuevamente.',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleChange(event) {
    const { name, value, checked, type } = event.target;
    setValues((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <section className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold text-navy">Crear cuenta</h1>
        <p className="mt-2 text-sm text-navy/75">
          El registro público crea una cuenta de cliente.
        </p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <FormField
            id="name"
            name="name"
            label="Nombre"
            autoComplete="name"
            value={values.name}
            onChange={handleChange}
            error={errors.name}
          />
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
            label="Contraseña (mínimo 12 caracteres)"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
          />
          <FormField
            id="privacyAccepted"
            name="privacyAccepted"
            label="Acepto la política de privacidad y el tratamiento de mis datos."
            type="checkbox"
            checked={values.privacyAccepted}
            onChange={handleChange}
            error={errors.privacyAccepted}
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
            {isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
        </form>
        <p className="mt-5 text-sm text-navy">
          ¿Ya tienes cuenta?{' '}
          <Link className="font-medium text-primary underline" to="/login">
            Inicia sesión
          </Link>
        </p>
      </section>
    </main>
  );
}

export default RegisterPage;
