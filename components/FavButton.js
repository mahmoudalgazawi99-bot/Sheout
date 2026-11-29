'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { theme } from '@/lib/theme';

const KEY = 'sheout_favs';

export function readFavs() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeFavs(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100)));
  } catch {}
  window.dispatchEvent(new Event('favs-updated'));
}

export default function FavButton({ productId, style }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const sync = () => setOn(readFavs().includes(productId));
    sync();
    window.addEventListener('favs-updated', sync);
    return () => window.removeEventListener('favs-updated', sync);
  }, [productId]);

  function toggle(e) {
    e.preventDefault();
    e.stopPropagation();
    const list = readFavs();
    writeFavs(list.includes(productId) ? list.filter((x) => x !== productId) : [productId, ...list]);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="favorite"
      style={{
        width: 36,
        height: 36,
        borderRadius: '50%',
        border: 'none',
        background: 'rgba(255,255,255,0.92)',
        color: on ? '#c0392b' : theme.ink,
        fontSize: 20,
        lineHeight: '36px',
        padding: 0,
        cursor: 'pointer',
        boxShadow: theme.shadow,
        ...style,
      }}
    >
      {on ? '♥' : '♡'}
    </button>
  );
}

export function FavLink() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(readFavs().length);
    sync();
    window.addEventListener('favs-updated', sync);
    return () => window.removeEventListener('favs-updated', sync);
  }, []);

  return (
    <Link
      href="/favorites"
      aria-label="favorites"
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 40,
        height: 40,
        borderRadius: '50%',
        border: `1px solid ${theme.line}`,
        background: theme.card,
        color: theme.ink,
        textDecoration: 'none',
        fontSize: 20,
      }}
    >
      ♡
      {count > 0 && (
        <span
          style={{
            position: 'absolute',
            top: -4,
            insetInlineEnd: -4,
            minWidth: 18,
            height: 18,
            padding: '0 5px',
            borderRadius: 999,
            background: theme.ink,
            color: theme.gold,
            fontSize: 11,
            fontWeight: 700,
            lineHeight: '18px',
            textAlign: 'center',
            boxSizing: 'border-box',
          }}
        >
          {count}
        </span>
      )}
    </Link>
  );
}
