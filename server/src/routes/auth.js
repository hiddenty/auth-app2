import crypto from 'node:crypto';
import { Router } from 'express';
import { config } from '../config.js';
import { User } from '../models/User.js';
import { checkLogin, hashPassword } from '../lib/passwords.js';
import { endSession, startSession } from '../lib/session.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, validate } from '../middleware/errors.js';
import { forgotSchema, loginSchema, registerSchema, resetSchema } from '../schemas.js';

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

// Express 5 forwards rejected promises from async handlers to the error handler,
// so the handlers below need no try/catch.
export function authRoutes({ mailer }) {
  const router = Router();

  router.post('/register', validate(registerSchema), async (req, res) => {
    const { name, email, password } = req.body;
    if (await User.exists({ email })) throw new HttpError(409, 'An account with that email already exists');
    const user = await User.create({ name, email, passwordHash: await hashPassword(password) });
    startSession(res, user);
    res.status(201).json({ user: user.toPublic() });
  });

  router.post('/login', validate(loginSchema), async (req, res) => {
    const user = await User.findOne({ email: req.body.email }).select('+passwordHash +tokenVersion');
    // One message for "no such user" and "wrong password": nothing to learn from the reply.
    if (!(await checkLogin(user, req.body.password))) throw new HttpError(401, 'Incorrect email or password');
    startSession(res, user);
    res.json({ user: user.toPublic() });
  });

  router.post('/logout', (_req, res) => {
    endSession(res);
    res.status(204).end();
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user.toPublic() });
  });

  router.post('/forgot-password', validate(forgotSchema), async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      user.resetTokenHash = sha256(token);
      user.resetTokenExpires = new Date(Date.now() + config.resetTokenMinutes * 60_000);
      await user.save();
      try {
        await mailer.sendPasswordReset(user.email, `${config.appUrl}/reset-password/${token}`);
      } catch (err) {
        console.error('password reset email failed:', err.message);
      }
    }
    // The same answer whether or not the account exists.
    res.json({ message: 'If an account uses that email, a reset link is on its way.' });
  });

  router.post('/reset-password', validate(resetSchema), async (req, res) => {
    const user = await User.findOne({
      resetTokenHash: sha256(req.body.token),
      resetTokenExpires: { $gt: new Date() },
    }).select('+tokenVersion');
    if (!user) throw new HttpError(400, 'This reset link is invalid or has expired. Ask for a new one.');

    user.passwordHash = await hashPassword(req.body.password);
    user.resetTokenHash = undefined; // single use
    user.resetTokenExpires = undefined;
    user.tokenVersion += 1; // sign out every existing session
    await user.save();
    res.json({ message: 'Password updated. Sign in with your new password.' });
  });

  return router;
}
