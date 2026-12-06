import { useNavigate } from 'react-router';
import { useAuth } from '../auth.jsx';
import { Alert, AuthCard, Button, Field, TextLink, useForm } from '../components/ui.jsx';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const form = useForm({ name: '', email: '', password: '' }, async (values) => {
    await register(values);
    navigate('/profile', { replace: true });
  });

  return (
    <AuthCard
      title="Create your account"
      footer={<>Already have an account? <TextLink to="/login">Sign in</TextLink></>}
    >
      <form onSubmit={form.submit} className="space-y-4" noValidate>
        <Alert>{form.error}</Alert>
        <Field label="Name" autoComplete="name" required {...form.bind('name')} />
        <Field label="Email" type="email" autoComplete="email" required {...form.bind('email')} />
        <Field label="Password" type="password" autoComplete="new-password" required
          hint="At least 8 characters." {...form.bind('password')} />
        <Button type="submit" busy={form.busy} className="w-full">Create account</Button>
      </form>
    </AuthCard>
  );
}
