import { useState } from 'react';

// The user's image when it loads, otherwise their initials.
export function Avatar({ user, size = 'size-10' }) {
  // Remember which URL failed, so a new URL gets a fresh try.
  const [brokenUrl, setBrokenUrl] = useState(null);
  const initials = user.name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');

  if (user.avatarUrl && user.avatarUrl !== brokenUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setBrokenUrl(user.avatarUrl)}
        className={`${size} rounded-full object-cover ring-1 ring-slate-200`}
      />
    );
  }
  return (
    <span className={`${size} inline-flex items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700`}>
      {initials}
    </span>
  );
}
