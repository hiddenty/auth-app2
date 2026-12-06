import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Tests use a real MongoDB (docker compose locally, a service container in CI).
    env: {
      MONGO_URL: process.env.MONGO_URL ?? 'mongodb://localhost:27017/auth_app_test',
      JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
      BCRYPT_ROUNDS: '4', // fast hashing in tests only
      AUTH_RATE_LIMIT: '1000',
      APP_URL: 'http://app.test',
    },
    fileParallelism: false, // the files share one database
    testTimeout: 15_000,
  },
});
