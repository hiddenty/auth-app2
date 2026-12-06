import { useState } from 'react';
import { api } from '../api.js';
import { Alert, AuthCard, Button, Field, TextLink, useForm } from '../components/ui.jsx';

export function ForgotPassword() {
  const [sent, setSent] = useState('');
  const form = useForm({ email: '' }, async (values) => {
    setSent((await api.forgotPassword(values)).message);
  });

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter your account's email and we'll send you a link to choose a new password."
      footer={<>Remembered it? <TextLink to="/login">Back to sign in</TextLink></>}
    >
      {sent ? (
        <div className="space-y-3">
          <Alert kind="success">{sent}</Alert>
          <p className="text-sm text-slate-600">
            The link works for 30 minutes. Running locally? Open the mail catcher at{' '}
            <a href="http://localhost:8025" target="_blank" rel="noreferrer" className="font-semibold text-indigo-600">localhost:8025</a>.
          </p>
        </div>
      ) : (
        <form onSubmit={form.submit} className="space-y-4" noValidate>
          <Alert>{form.error}</Alert>
          <Field label="Email" type="email" autoComplete="email" required {...form.bind('email')} />
          <Button type="submit" busy={form.busy} className="w-full">Send reset link</Button>
        </form>
      )}
    </AuthCard>
  );
}
