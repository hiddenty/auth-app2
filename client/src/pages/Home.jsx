import { Link } from 'react-router';
import { useAuth } from '../auth.jsx';

export function Home() {
  const { user } = useAuth();
  return (
    <div className="py-16 sm:py-24">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">MERN authentication</h1>
      <p className="mt-4 max-w-xl text-lg text-slate-600">
        A small full-stack app built with React, Express and MongoDB.
      </p>
      <div className="mt-8 flex gap-3">
        {user ? (
          <Link to="/profile" className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
            Go to your profile
          </Link>
        ) : (
          <>
            <Link to="/register" className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
              Create an account
            </Link>
            <Link to="/login" className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
              Sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
