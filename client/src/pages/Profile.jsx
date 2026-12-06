import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { Alert, Button, Field, useForm } from '../components/ui.jsx';

function Section({ title, description, children, tone = 'default' }) {
  return (
    <section className={`grid gap-6 rounded-2xl border bg-white p-6 md:grid-cols-3
      ${tone === 'danger' ? 'border-red-200' : 'border-slate-200'}`}>
      <div>
        <h2 className={`font-semibold ${tone === 'danger' ? 'text-red-700' : ''}`}>{title}</h2>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>
      <div className="md:col-span-2">{children}</div>
    </section>
  );
}

function DetailsForm() {
  const { user, setUser } = useAuth();
  const [saved, setSaved] = useState(false);
  const form = useForm({ name: user.name, avatarUrl: user.avatarUrl }, async (values) => {
    setSaved(false);
    setUser((await api.updateProfile(values)).user);
    setSaved(true);
  });

  return (
    <form onSubmit={form.submit} className="space-y-4" noValidate>
      <Alert>{form.error}</Alert>
      {saved && !form.error && <Alert kind="success">Profile saved.</Alert>}
      <div className="flex items-center gap-4">
        {/* Live preview; only https links are tried (the server and the CSP allow nothing else). */}
        <Avatar
          user={{
            ...user,
            name: form.values.name || user.name,
            avatarUrl: form.values.avatarUrl.startsWith('https://') ? form.values.avatarUrl : '',
          }}
          size="size-14"
        />
        <div className="text-sm">
          <p className="font-medium">{user.email}</p>
          <p className="text-slate-500">Member since {new Date(user.createdAt).toLocaleDateString()}</p>
        </div>
      </div>
      <Field label="Name" autoComplete="name" {...form.bind('name')} />
      <Field label="Avatar URL" type="url" placeholder="https://..." hint="Optional. An https:// link to an image."
        {...form.bind('avatarUrl')} />
      <Button type="submit" busy={form.busy}>Save changes</Button>
    </form>
  );
}

function PasswordForm() {
  const [done, setDone] = useState('');
  const form = useForm({ currentPassword: '', newPassword: '' }, async (values, { setValues }) => {
    setDone('');
    setDone((await api.changePassword(values)).message);
    setValues({ currentPassword: '', newPassword: '' });
  });

  return (
    <form onSubmit={form.submit} className="space-y-4" noValidate>
      <Alert>{form.error}</Alert>
      {done && !form.error && <Alert kind="success">{done}</Alert>}
      <Field label="Current password" type="password" autoComplete="current-password" {...form.bind('currentPassword')} />
      <Field label="New password" type="password" autoComplete="new-password" hint="At least 8 characters."
        {...form.bind('newPassword')} />
      <Button type="submit" busy={form.busy}>Change password</Button>
    </form>
  );
}

function DeleteAccount() {
  const { signedOut } = useAuth();
  const [open, setOpen] = useState(false);
  const form = useForm({ password: '' }, async (values) => {
    await api.deleteAccount(values);
    signedOut('/'); // RequireAuth sends the visitor home
  });

  if (!open) {
    return <Button variant="danger" onClick={() => setOpen(true)}>Delete my account</Button>;
  }
  return (
    <form onSubmit={form.submit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-700">
        This removes your account and profile straight away. It cannot be undone.
      </p>
      <Alert>{form.error}</Alert>
      <Field label="Confirm with your password" type="password" autoComplete="current-password" {...form.bind('password')} />
      <div className="flex gap-3">
        <Button type="submit" variant="danger" busy={form.busy}>Delete permanently</Button>
        <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}

export function Profile() {
  const { user } = useAuth();
  return (
    <div className="space-y-6 py-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Hi, {user.name.split(' ')[0]}</h1>
        <p className="mt-1 text-sm text-slate-600">Manage your profile, password and account.</p>
      </div>
      <Section title="Profile" description="Your name and picture, shown in the header.">
        <DetailsForm />
      </Section>
      <Section title="Password" description="Changing it signs you out on every other device.">
        <PasswordForm />
      </Section>
      <Section title="Delete account" description="Permanently remove your account and data." tone="danger">
        <DeleteAccount />
      </Section>
    </div>
  );
}
