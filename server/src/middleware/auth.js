import { User } from '../models/User.js';
import { COOKIE_NAME, readSession } from '../lib/session.js';
import { HttpError } from './errors.js';

// Loads the signed-in user onto req.user, or answers 401.
// The token's version must match the user's current tokenVersion, so sessions
// issued before a password change stop working straight away.
export async function requireAuth(req, _res, next) {
  const payload = readSession(req.cookies?.[COOKIE_NAME]);
  if (!payload) return next(new HttpError(401, 'Please sign in'));

  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user || user.tokenVersion !== payload.v) return next(new HttpError(401, 'Please sign in'));

  req.user = user;
  next();
}
