import { Router } from 'express';
import { User } from '../models/User.js';
import { checkPassword, hashPassword } from '../lib/passwords.js';
import { endSession, startSession } from '../lib/session.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, validate } from '../middleware/errors.js';
import { changePasswordSchema, deleteAccountSchema, profileSchema } from '../schemas.js';

// Re-reads the hash for a sensitive action: req.user was loaded without it.
async function confirmPassword(userId, password) {
  const user = await User.findById(userId).select('+passwordHash +tokenVersion');
  if (!user || !(await checkPassword(password, user.passwordHash))) {
    throw new HttpError(401, 'That password is not correct');
  }
  return user;
}

export function userRoutes() {
  const router = Router();
  router.use(requireAuth);

  router.patch('/me', validate(profileSchema), async (req, res) => {
    Object.assign(req.user, req.body);
    await req.user.save();
    res.json({ user: req.user.toPublic() });
  });

  router.put('/me/password', validate(changePasswordSchema), async (req, res) => {
    const user = await confirmPassword(req.user._id, req.body.currentPassword);
    user.passwordHash = await hashPassword(req.body.newPassword);
    user.tokenVersion += 1; // other devices are signed out...
    await user.save();
    startSession(res, user); // ...and this one gets a fresh session
    res.json({ message: 'Password changed. Other devices have been signed out.' });
  });

  router.delete('/me', validate(deleteAccountSchema), async (req, res) => {
    const user = await confirmPassword(req.user._id, req.body.password);
    await user.deleteOne();
    endSession(res);
    res.status(204).end();
  });

  return router;
}
