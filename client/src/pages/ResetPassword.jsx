import { useNavigate, useParams } from 'react-router';
import { api } from '../api.js';
import { Alert, AuthCard, Button, Field, TextLink, useForm } from '../components/ui.jsx';

export function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const form = useForm({ password: '', confirm: '' }, async (values) => {
    if (values.password !== values.confirm) {
      form.setError('The two passwords do not match.');
      return;
    }
    const { message } = await api.resetPassword({ token, password: values.password });
    navigate('/login', { replace: true, state: { notice: message } });
  });

  return (
    <AuthCard
      title="Choose a new password"
      subtitle="You'll be signed out on every device and can sign in with the new one."
      footer={<>Link expired? <TextLink to="/forgot-password">Ask for a new one</TextLink></>}
    >
      <form onSubmit={form.submit} className="space-y-4" noValidate>
        <Alert>{form.error}</Alert>
        <Field label="New password" type="password" autoComplete="new-password" required
          hint="At least 8 characters." {...form.bind('password')} />
        <Field label="Repeat new password" type="password" autoComplete="new-password" required {...form.bind('confirm')} />
        <Button type="submit" busy={form.busy} className="w-full">Update password</Button>
      </form>
    </AuthCard>
  );
}
