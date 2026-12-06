# auth-app2

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)

A MERN authentication app: sign up, sign in, edit your profile, change or reset your password
by email, and delete your account. React and Tailwind on the front, Express and MongoDB behind,
all started with one `docker compose up`.

![Profile page](docs/img/profile.png)

## Features

- **Sign up and sign in** with email and password. Passwords are hashed with bcrypt.
- **Sessions in an httpOnly cookie** holding a signed JWT. Page JavaScript can't read it, so an
  XSS bug can't steal the session the way it could from `localStorage`.
- **Profile:** change your name and avatar (https image URLs only).
- **Change password:** needs the current password. Every other device is signed out; this one
  stays signed in.
- **Forgot password:** emails a reset link that works once and expires after 30 minutes. Only a
  SHA-256 hash of the token is stored, and the reply is the same whether or not the email has
  an account.
- **Delete account**, confirmed with the password.
- **Abuse limits:** 20 auth requests per IP per 15 minutes, one error message for every failed
  login (wrong email or wrong password), and equal timing for both.
- **Validation** with zod on the server; errors appear next to the field they belong to.

| Sign-up validation | Password reset |
|---|---|
| ![Sign-up form showing field errors](docs/img/register-errors.png) | ![Reset link sent](docs/img/forgot-password.png) |

## Quick start

You need Docker with the Compose plugin.

```bash
git clone https://github.com/hiddenty/auth-app2.git
cd auth-app2
cp .env.example .env
sed -i "s/^JWT_SECRET=.*/JWT_SECRET=$(openssl rand -hex 32)/" .env
docker compose up -d --build
```

| URL | What |
|---|---|
| http://localhost:8080 | The app |
| http://localhost:8025 | Mailpit: every email the app sends, including reset links |

Stop it with `docker compose down`. Add `-v` to also delete the database volume.

## How it fits together

```mermaid
flowchart LR
  B[Browser] -->|:8080| N[nginx<br/>React build]
  N -->|/api/*| A[Express API]
  A --> M[(MongoDB)]
  A -->|SMTP| P[Mailpit]
  B -.->|:8025| P
```

nginx serves the built React app and proxies `/api` to Express, so the browser talks to a
single origin. That keeps the session cookie simple: no CORS, and `SameSite=Lax` blocks
cross-site form posts.

## API

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | `name, email, password` | 201, sets the session cookie |
| POST | `/api/auth/login` | `email, password` | sets the session cookie |
| POST | `/api/auth/logout` | | 204, clears the cookie |
| GET | `/api/auth/me` | | the signed-in user, or 401 |
| POST | `/api/auth/forgot-password` | `email` | always 200 |
| POST | `/api/auth/reset-password` | `token, password` | single use; signs out all sessions |
| PATCH | `/api/users/me` | `name?, avatarUrl?` | signed in |
| PUT | `/api/users/me/password` | `currentPassword, newPassword` | signed in; signs out other sessions |
| DELETE | `/api/users/me` | `password` | signed in; 204 |
| GET | `/api/health` | | 200 when MongoDB is connected |

Errors come back as `{ "error": "...", "details": [{ "field": "email", "message": "..." }] }`.

**Signing out everywhere.** Each user has a `tokenVersion` that is copied into every session
token. A password change or reset increments it, and the auth middleware rejects any token
carrying an old version. JWTs normally can't be revoked before they expire; this makes them
revocable at the cost of one database read per request.

## Tests

The API has 18 integration tests (Vitest and Supertest against a real MongoDB). They cover
cookie flags, hashing, duplicate and invalid input, identical login failures, reset links
(single use, expiry, stored as a hash), session revocation, profile rules and account deletion.

```bash
docker compose up -d mongo
docker run --rm --network auth-app_default -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD/server:/app" -w /app \
  -e MONGO_URL=mongodb://mongo:27017/auth_app_test node:24.23.0-alpine sh -c "npm ci && npm test"
```

CI runs the API tests, the client build and both Docker image builds on every push.

## Development without Docker

With Node 24 and a MongoDB on `localhost:27017`:

```bash
cd server && npm install && node --env-file=../.env --watch src/server.js
cd client && npm install && npm run dev     # http://localhost:5173, proxies /api to :4000
```

## Local shortcuts and what production would use

| Here | In production | Why |
|---|---|---|
| MongoDB without authentication, on the internal Docker network | A user/password or x.509 auth, TLS, backups (or MongoDB Atlas) | Anyone who reaches the database owns every account |
| Mailpit catches all email | A real SMTP provider (SES, Postmark, Mailgun) with SPF/DKIM set up | Reset links have to reach a real inbox without landing in spam |
| `COOKIE_SECURE=false` over plain HTTP | HTTPS everywhere and `COOKIE_SECURE=true` | Without TLS the session cookie can be sniffed |
| `JWT_SECRET` in `.env` | A secrets manager, with a planned way to rotate the key | A leaked secret lets anyone forge sessions |
| In-memory rate limiter | A shared store (Redis) | Counts are per process and reset on restart |
| No email verification at sign-up | A verify-your-email step | Proves the address belongs to the user |

## Project layout

```
server/   Express API: routes, zod schemas, auth middleware, Mongoose model, tests
client/   React + Vite + Tailwind; nginx config for the production image
compose.yaml   mongo, mailpit, api, web
```

## Roadmap

- Email verification at sign-up
- Google sign-in (OAuth)
- Deploy: API on Render, client on Vercel, database on Atlas

## License

MIT
