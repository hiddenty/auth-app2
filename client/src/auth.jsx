import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { api } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // undefined = still asking the server, null = signed out
  const [user, setUser] = useState(undefined);
  // Where RequireAuth should send someone who has just signed out or deleted
  // their account. Navigation in react-router runs as a low-priority update, so
  // calling navigate() next to setUser(null) loses the race to the guard's
  // own redirect; the guard reads this instead.
  const exitTo = useRef(null);

  useEffect(() => {
    api.me().then((d) => setUser(d.user)).catch(() => setUser(null));
  }, []);

  const signedIn = useCallback((u) => {
    exitTo.current = null;
    setUser(u);
  }, []);
  const signedOut = useCallback((to = '/login') => {
    exitTo.current = to;
    setUser(null);
  }, []);

  const login = useCallback(async (body) => signedIn((await api.login(body)).user), [signedIn]);
  const register = useCallback(async (body) => signedIn((await api.register(body)).user), [signedIn]);
  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    signedOut('/login');
  }, [signedOut]);

  const value = useMemo(
    () => ({ user, setUser, login, register, logout, signedOut, exitTo }),
    [user, login, register, logout, signedOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Sends signed-out visitors to /login and brings them back afterwards.
export function RequireAuth({ children }) {
  const { user, exitTo } = useAuth();
  const location = useLocation();
  if (user === undefined) return <PageSpinner />;
  if (!user) {
    if (exitTo.current) return <Navigate to={exitTo.current} replace />;
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}

// Signed-in users have no business on the login or sign-up pages.
export function GuestOnly({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (user === undefined) return <PageSpinner />;
  // Same target the login form navigates to, so the two never disagree.
  if (user) return <Navigate to={location.state?.from ?? '/profile'} replace />;
  return children;
}

function PageSpinner() {
  return (
    <div className="flex justify-center py-24" role="status" aria-label="Loading">
      <span className="size-6 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
    </div>
  );
}
