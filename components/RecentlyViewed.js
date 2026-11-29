'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { priceInfo } from '@/lib/pricing';
import { money, pick } from '@/lib/i18n';
import { theme } from '@/lib/theme';

const KEY = 'sheout_recent';

function readRecent() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function TrackView({ productId }) {
  useEffect(() => {
    try {
      const list = [productId, ...readRecent().filter((x) => x !== productId)].slice(0, 12);
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {}
  }, [productId]);
  return null;
}

export default function RecentlyViewed({ lang, exclude }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const ids = readRecent().filter((x) => x !== exclude).slice(0, 10);
    if (ids.length === 0) return;
    fetch(`/api/products/by-ids?ids=${ids.join(',')}`)
      .then((r) => r.json())
      .then((d) => setItems(Array.isArray(d.products) ? d.products : []))
      .catch(() => {});
  }, [exclude]);

  if (items.length === 0) return null;
  const ar = lang === 'ar';

  return (
    <div>
      <div style={{ margin: '28px 0 14px' }}>
        <h2 style={{ fontFamily: theme.serif, fontSize: 24, fontWeight: 600, margin: 0 }}>
          {ar ? 'شاهدتها مؤخراً' : 'Recently viewed'}
        </h2>
        <div style={{ width: 36, height: 3, background: theme.gold, borderRadius: 2, marginTop: 6 }} />
      </div>
      <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 6 }}>
        {items.map((p) => {
          const info = priceInfo(p);
          return (
            <Link
              key={p.id}
              href={`/products/${p.id}`}
              style={{
                flex: '0 0 132px',
                textDecoration: 'none',
                color: 'inherit',
                background: theme.card,
                borderRadius: theme.radius,
                overflow: 'hidden',
                border: `1px solid ${theme.line}`,
                boxShadow: theme.shadow,
              }}
            >
              <img
                src={p.image || ''}
                alt=""
                style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', background: theme.goldSoft, display: 'block' }}
              />
              <div style={{ padding: '8px 10px' }}>
                <div style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.4, height: 34, overflow: 'hidden' }}>
                  {pick(lang, p.name, p.name_ar)}
                </div>
                <b style={{ fontSize: 13, color: info.was ? theme.gold : theme.ink }}>{money(lang, info.current)}</b>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
