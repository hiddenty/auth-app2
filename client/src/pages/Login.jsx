import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth.jsx';
import { Alert, AuthCard, Button, Field, TextLink, useForm } from '../components/ui.jsx';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notice = location.state?.notice;
  const form = useForm({ email: location.state?.email ?? '', password: '' }, async (values) => {
    await login(values);
    navigate(location.state?.from ?? '/profile', { replace: true });
  });

  return (
    <AuthCard
      title="Welcome back"
      footer={<>New here? <TextLink to="/register">Create an account</TextLink></>}
    >
      <form onSubmit={form.submit} className="space-y-4" noValidate>
        {!form.error && <Alert kind="success">{notice}</Alert>}
        <Alert>{form.error}</Alert>
        <Field label="Email" type="email" autoComplete="email" required {...form.bind('email')} />
        <div>
          <Field label="Password" type="password" autoComplete="current-password" required {...form.bind('password')} />
          <Link to="/forgot-password" className="mt-2 inline-block text-xs font-medium text-indigo-600 hover:text-indigo-500">
            Forgot your password?
          </Link>
        </div>
        <Button type="submit" busy={form.busy} className="w-full">Sign in</Button>
      </form>
    </AuthCard>
  );
}
