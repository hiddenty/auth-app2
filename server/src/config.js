// All settings come from the environment (.env in development, see .env.example).
// Required values fail fast at start-up instead of failing on the first request.

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

function number(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${name} must be a number, got "${raw}"`);
  return value;
}

const jwtSecret = required('JWT_SECRET');
if (jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');

export const config = {
  port: number('PORT', 4000),
  mongoUrl: required('MONGO_URL'),
  jwtSecret,
  sessionDays: number('SESSION_DAYS', 7),
  // Secure cookies are only sent over HTTPS. Off for the local http://localhost setup.
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  appUrl: (process.env.APP_URL ?? 'http://localhost:8080').replace(/\/$/, ''),
  resetTokenMinutes: number('RESET_TOKEN_MINUTES', 30),
  authRateLimit: number('AUTH_RATE_LIMIT', 20), // requests per IP per 15 min on /api/auth
  bcryptRounds: number('BCRYPT_ROUNDS', 12),
  smtp: {
    host: process.env.SMTP_HOST ?? 'localhost',
    port: number('SMTP_PORT', 1025),
    user: process.env.SMTP_USER || undefined,
    pass: process.env.SMTP_PASS || undefined,
    from: process.env.MAIL_FROM ?? 'Auth App <no-reply@auth-app.local>',
  },
};
