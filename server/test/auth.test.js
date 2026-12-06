import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';

// A fake mailer that keeps the reset links instead of sending them.
const sent = [];
const mailer = { sendPasswordReset: async (to, link) => sent.push({ to, link }) };
const app = createApp({ mailer });

const alice = { name: 'Alice', email: 'alice@example.com', password: 'correct-horse-1' };

// supertest agents keep cookies between requests, like a browser.
async function signedUpAgent(user = alice) {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send(user).expect(201);
  return agent;
}

const tokenFrom = (link) => link.split('/reset-password/')[1];

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URL);
  await User.syncIndexes();
});
beforeEach(async () => {
  await User.deleteMany({});
  sent.length = 0;
});
afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('register', () => {
  it('creates the user, sets an httpOnly session cookie and never returns the hash', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...alice, email: ' Alice@Example.COM ' });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Alice', email: 'alice@example.com' });
    expect(JSON.stringify(res.body)).not.toMatch(/password|hash/i);
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/^session=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
  });

  it('stores a bcrypt hash, not the password', async () => {
    await signedUpAgent();
    const stored = await User.findOne({ email: alice.email }).select('+passwordHash');
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(stored.passwordHash).not.toContain(alice.password);
  });

  it('rejects a duplicate email with 409', async () => {
    await signedUpAgent();
    const res = await request(app).post('/api/auth/register').send(alice);
    expect(res.status).toBe(409);
  });

  it('returns field-level errors for bad input', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: '', email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field).sort()).toEqual(['email', 'name', 'password']);
  });

  it('answers 400 to malformed JSON', async () => {
    const res = await request(app).post('/api/auth/register').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
});

describe('login, me and logout', () => {
  it('logs in and reads the profile with the cookie', async () => {
    await signedUpAgent();
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: alice.email, password: alice.password }).expect(200);
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.user.email).toBe(alice.email);
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    await signedUpAgent();
    const wrong = await request(app).post('/api/auth/login').send({ email: alice.email, password: 'wrong-password' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'bob@example.com', password: 'whatever1' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('requires a session for /me', async () => {
    await request(app).get('/api/auth/me').expect(401);
    await request(app).get('/api/auth/me').set('Cookie', 'session=forged.token.value').expect(401);
  });

  it('logout clears the cookie', async () => {
    const agent = await signedUpAgent();
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });
});

describe('password reset', () => {
  it('does not reveal whether an email has an account', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(0);
  });

  it('emails a single-use link that sets a new password and signs out old sessions', async () => {
    const oldSession = await signedUpAgent();
    await request(app).post('/api/auth/forgot-password').send({ email: alice.email }).expect(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].link).toMatch(/^http:\/\/app\.test\/reset-password\/[a-f0-9]{64}$/);

    const token = tokenFrom(sent[0].link);
    await request(app).post('/api/auth/reset-password').send({ token, password: 'brand-new-pass' }).expect(200);

    // the link only works once
    await request(app).post('/api/auth/reset-password').send({ token, password: 'another-pass-1' }).expect(400);
    // old password out, new password in, old session revoked
    await request(app).post('/api/auth/login').send({ email: alice.email, password: alice.password }).expect(401);
    await request(app).post('/api/auth/login').send({ email: alice.email, password: 'brand-new-pass' }).expect(200);
    await oldSession.get('/api/auth/me').expect(401);
  });

  it('stores only a hash of the reset token', async () => {
    await signedUpAgent();
    await request(app).post('/api/auth/forgot-password').send({ email: alice.email });
    const stored = await User.findOne({ email: alice.email }).select('+resetTokenHash');
    expect(stored.resetTokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(stored.resetTokenHash).not.toBe(tokenFrom(sent[0].link));
  });

  it('rejects an expired link', async () => {
    await signedUpAgent();
    await request(app).post('/api/auth/forgot-password').send({ email: alice.email });
    await User.updateOne({ email: alice.email }, { resetTokenExpires: new Date(Date.now() - 1000) });
    const token = tokenFrom(sent[0].link);
    await request(app).post('/api/auth/reset-password').send({ token, password: 'brand-new-pass' }).expect(400);
  });
});

describe('profile', () => {
  it('updates name and avatar', async () => {
    const agent = await signedUpAgent();
    const res = await agent.patch('/api/users/me').send({ name: 'Alice A.', avatarUrl: 'https://example.com/a.png' });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: 'Alice A.', avatarUrl: 'https://example.com/a.png' });
  });

  it('only accepts https avatar URLs and ignores fields it does not own', async () => {
    const agent = await signedUpAgent();
    await agent.patch('/api/users/me').send({ avatarUrl: 'javascript:alert(1)' }).expect(400);
    await agent.patch('/api/users/me').send({ avatarUrl: 'http://example.com/a.png' }).expect(400);
    await agent.patch('/api/users/me').send({ name: 'Mallory', email: 'evil@example.com' }).expect(200);
    const me = await agent.get('/api/auth/me');
    expect(me.body.user.email).toBe(alice.email);
  });

  it('changes the password, keeps this session and signs out the others', async () => {
    const thisDevice = await signedUpAgent();
    const otherDevice = request.agent(app);
    await otherDevice.post('/api/auth/login').send({ email: alice.email, password: alice.password }).expect(200);

    await thisDevice.put('/api/users/me/password')
      .send({ currentPassword: 'wrong-password', newPassword: 'brand-new-pass' }).expect(401);
    await thisDevice.put('/api/users/me/password')
      .send({ currentPassword: alice.password, newPassword: 'brand-new-pass' }).expect(200);

    await thisDevice.get('/api/auth/me').expect(200);
    await otherDevice.get('/api/auth/me').expect(401);
  });

  it('deletes the account only with the right password', async () => {
    const agent = await signedUpAgent();
    await agent.delete('/api/users/me').send({ password: 'wrong-password' }).expect(401);
    await agent.delete('/api/users/me').send({ password: alice.password }).expect(204);
    await agent.get('/api/auth/me').expect(401);
    expect(await User.countDocuments()).toBe(0);
  });
});

describe('plumbing', () => {
  it('reports health and 404s unknown API routes as JSON', async () => {
    await request(app).get('/api/health').expect(200, { status: 'ok', db: 'up' });
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/No route/);
  });
});
