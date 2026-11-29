'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readFavs } from '@/components/FavButton';
import FavButton from '@/components/FavButton';
import { useLang } from '@/components/LangProvider';
import LangToggle from '@/components/LangToggle';
import CartLink from '@/components/CartLink';
import { priceInfo } from '@/lib/pricing';
import { money, pick } from '@/lib/i18n';
import { theme } from '@/lib/theme';

export default function FavoritesPage() {
  const lang = useLang();
  const ar = lang === 'ar';
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function load() {
      const ids = readFavs().slice(0, 40);
      if (ids.length === 0) {
        setItems([]);
        setReady(true);
        return;
      }
      try {
        const res = await fetch(`/api/products/by-ids?ids=${ids.join(',')}`);
        const d = await res.json();
        setItems(Array.isArray(d.products) ? d.products : []);
      } catch {}
      setReady(true);
    }
    load();
    window.addEventListener('favs-updated', load);
    return () => window.removeEventListener('favs-updated', load);
  }, []);

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link href="/" style={{ color: theme.ink, textDecoration: 'none', fontSize: 14 }}>
          {ar ? '→ ' : '← '}
          {ar ? 'العودة إلى SHEOUT' : 'Back to SHEOUT'}
        </Link>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <LangToggle />
          <CartLink />
        </div>
      </div>

      <div style={{ margin: '14px 0 16px' }}>
        <h1 style={{ fontFamily: theme.serif, fontSize: 28, fontWeight: 600, margin: 0 }}>
          {ar ? 'المفضلة' : 'Favorites'}
        </h1>
        <div style={{ width: 36, height: 3, background: theme.gold, borderRadius: 2, marginTop: 6 }} />
      </div>

      {ready && items.length === 0 && (
        <p style={{ color: theme.muted, lineHeight: 1.8 }}>
          {ar
            ? 'ما في منتجات مفضلة. اضغط على القلب ♡ بأي منتج لتحفظه هون (بتنحفظ على جهازك).'
            : 'No favorites yet. Tap the heart ♡ on any product to save it here (stored on your device).'}
        </p>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
        {items.map((p) => {
          const info = priceInfo(p);
          return (
            <div key={p.id} style={{ position: 'relative' }}>
              <Link
                href={`/products/${p.id}`}
                style={{
                  background: theme.card,
                  borderRadius: theme.radius,
                  overflow: 'hidden',
                  boxShadow: theme.shadow,
                  border: `1px solid ${theme.line}`,
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'block',
                }}
              >
                <img
                  src={p.image || ''}
                  alt={pick(lang, p.name, p.name_ar)}
                  style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', background: theme.goldSoft, display: 'block' }}
                />
                <div style={{ padding: '12px 14px' }}>
                  <b style={{ fontSize: 14, display: 'block' }}>{pick(lang, p.name, p.name_ar)}</b>
                  <div style={{ marginTop: 6 }}>
                    {info.was ? (
                      <>
                        <b style={{ color: theme.gold }}>{money(lang, info.current)}</b>{' '}
                        <s style={{ color: theme.muted, fontSize: 12 }}>{money(lang, info.was)}</s>
                      </>
                    ) : (
                      <b>{money(lang, info.current)}</b>
                    )}
                  </div>
                  {Number(p.quantity) <= 0 && (
                    <div style={{ fontSize: 12, color: '#b00', marginTop: 4 }}>{ar ? 'نفد' : 'Sold out'}</div>
                  )}
                </div>
              </Link>
              <FavButton productId={p.id} style={{ position: 'absolute', top: 8, insetInlineEnd: 8 }} />
            </div>
          );
        })}
      </div>
    </main>
  );
}
