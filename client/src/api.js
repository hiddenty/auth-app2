// Thin fetch wrapper. The session cookie travels automatically (same origin),
// so no token handling lives in the browser code.
export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.status = status;
    // { email: 'Enter a valid email address', ... } for showing next to inputs
    this.fields = Object.fromEntries(details.map((d) => [d.field, d.message]));
  }
}

async function call(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`, data.details);
  return data;
}

export const api = {
  me: () => call('GET', '/auth/me'),
  register: (body) => call('POST', '/auth/register', body),
  login: (body) => call('POST', '/auth/login', body),
  logout: () => call('POST', '/auth/logout'),
  forgotPassword: (body) => call('POST', '/auth/forgot-password', body),
  resetPassword: (body) => call('POST', '/auth/reset-password', body),
  updateProfile: (body) => call('PATCH', '/users/me', body),
  changePassword: (body) => call('PUT', '/users/me/password', body),
  deleteAccount: (body) => call('DELETE', '/users/me', body),
};
