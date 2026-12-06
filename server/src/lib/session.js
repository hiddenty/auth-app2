import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const COOKIE_NAME = 'session';

// The JWT lives in an httpOnly cookie: page JavaScript (and so an XSS payload)
// cannot read it, unlike a token kept in localStorage.
function cookieOptions() {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'lax', // not sent on cross-site POSTs: the basic CSRF defence
    path: '/',
  };
}

export function startSession(res, user) {
  const token = jwt.sign({ sub: user._id.toString(), v: user.tokenVersion }, config.jwtSecret, {
    expiresIn: `${config.sessionDays}d`,
  });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: config.sessionDays * 86_400_000 });
}

export function endSession(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

export function readSession(token) {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch {
    return null;
  }
}
