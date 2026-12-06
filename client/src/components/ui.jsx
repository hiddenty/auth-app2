import { useId, useState } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../api.js';

// Form state + submit handling shared by every form: field values, per-field
// errors from the API, a top-level error or success message, and a busy flag.
export function useForm(initial, onSubmit) {
  const [values, setValues] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const bind = (name) => ({
    name,
    value: values[name],
    error: fieldErrors[name],
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }));
      setFieldErrors((f) => ({ ...f, [name]: undefined }));
    },
  });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFieldErrors({});
    try {
      await onSubmit(values, { setValues });
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fields);
        setError(err.message);
      } else {
        setError('Something went wrong. Please try again.');
        console.error(err);
      }
    } finally {
      setBusy(false);
    }
  };

  return { values, setValues, bind, submit, error, setError, busy };
}

export function Field({ label, error, hint, type = 'text', ...props }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>
      <input
        id={id}
        type={type}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        className={`mt-1.5 block w-full rounded-lg border bg-white px-3 py-2 text-sm shadow-xs outline-none transition
          placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500/30
          ${error ? 'border-red-400 focus:border-red-500' : 'border-slate-300 focus:border-indigo-500'}`}
        {...props}
      />
      {(error || hint) && (
        <p id={`${id}-note`} className={`mt-1.5 text-xs ${error ? 'text-red-600' : 'text-slate-500'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

const buttonStyles = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-500 focus-visible:outline-indigo-600',
  secondary: 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 focus-visible:outline-slate-400',
  danger: 'bg-red-600 text-white hover:bg-red-500 focus-visible:outline-red-600',
};

export function Button({ variant = 'primary', busy, children, className = '', ...props }) {
  return (
    <button
      disabled={busy}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold shadow-xs
        transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60
        ${buttonStyles[variant]} ${className}`}
      {...props}
    >
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

export function Alert({ kind = 'error', children }) {
  if (!children) return null;
  const styles = kind === 'error'
    ? 'border-red-200 bg-red-50 text-red-700'
    : 'border-emerald-200 bg-emerald-50 text-emerald-700';
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2 text-sm ${styles}`}>
      {children}
    </div>
  );
}

// Centered card used by the sign-in, sign-up and reset pages.
export function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto w-full max-w-sm py-12 sm:py-20">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">{children}</div>
      {footer && <p className="mt-6 text-center text-sm text-slate-600">{footer}</p>}
    </div>
  );
}

export function TextLink({ to, children }) {
  return <Link to={to} className="font-semibold text-indigo-600 hover:text-indigo-500">{children}</Link>;
}
