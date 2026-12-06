import bcrypt from 'bcryptjs';
import { config } from '../config.js';

export const hashPassword = (password) => bcrypt.hash(password, config.bcryptRounds);
export const checkPassword = (password, hash) => bcrypt.compare(password, hash);

// Compared against when the email is unknown, so a failed login takes as long
// whether or not the account exists (no account discovery by timing).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', config.bcryptRounds);

export async function checkLogin(user, password) {
  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    return false;
  }
  return bcrypt.compare(password, user.passwordHash);
}
