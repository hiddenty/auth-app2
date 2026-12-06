import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));
const password = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use at most 72 characters'); // bcrypt ignores bytes past 72
const name = z.string().trim().min(1, 'Enter your name').max(60, 'Use at most 60 characters');

export const registerSchema = z.object({ name, email, password });
export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/, 'Invalid reset link'), password });

export const profileSchema = z
  .object({
    name: name.optional(),
    avatarUrl: z
      .union([z.literal(''), z.url({ protocol: /^https$/, message: 'Use an https:// image URL' })])
      .optional(),
  })
  .refine((v) => v.name !== undefined || v.avatarUrl !== undefined, { message: 'Nothing to update' });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: password,
});

export const deleteAccountSchema = z.object({ password: z.string().min(1, 'Enter your password to confirm') });
