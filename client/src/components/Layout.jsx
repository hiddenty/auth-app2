import { Link, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth.jsx';
import { Avatar } from './Avatar.jsx';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const signOut = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <img src="/favicon.svg" alt="" className="size-7" />
            Auth App
          </Link>
          {user ? (
            <div className="flex items-center gap-3">
              <Link to="/profile" className="flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900">
                <Avatar user={user} size="size-7" />
                <span className="hidden sm:inline">{user.name}</span>
              </Link>
              <button onClick={signOut} className="text-sm font-medium text-slate-500 hover:text-slate-900">Sign out</button>
            </div>
          ) : user === null ? (
            <div className="flex items-center gap-4 text-sm font-medium">
              <Link to="/login" className="text-slate-700 hover:text-slate-900">Sign in</Link>
              <Link to="/register" className="rounded-lg bg-indigo-600 px-3 py-1.5 text-white hover:bg-indigo-500">Sign up</Link>
            </div>
          ) : null}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4">
        <Outlet />
      </main>
      <footer className="py-6 text-center text-xs text-slate-400">
        MERN auth demo · React, Express, MongoDB, Tailwind
      </footer>
    </div>
  );
}
