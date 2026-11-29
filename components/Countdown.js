'use client';

import { useEffect, useState } from 'react';

const pad = (n) => String(n).padStart(2, '0');

export default function Countdown({ endsAt, lang = 'ar', style }) {
  const [left, setLeft] = useState(null);

  useEffect(() => {
    const end = new Date(endsAt).getTime();
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  if (left === null) return null;
  const ar = lang === 'ar';
  if (left <= 0) return <span style={style}>{ar ? 'انتهى العرض' : 'Offer ended'}</span>;

  const d = Math.floor(left / 86400000);
  const h = Math.floor((left % 86400000) / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);

  return (
    <span style={style}>
      {ar ? 'ينتهي خلال ' : 'Ends in '}
      <bdi dir="ltr">
        {d > 0 ? `${d}d ` : ''}
        {pad(h)}:{pad(m)}:{pad(s)}
      </bdi>
    </span>
  );
}
