import Link from 'next/link';
import FavButton from '@/components/FavButton';
import Countdown from '@/components/Countdown';
import { priceInfo, firstImage } from '@/lib/pricing';
import { money, pick } from '@/lib/i18n';
import { theme } from '@/lib/theme';

export default function ProductCard({ p, lang, now }) {
  const info = priceInfo(p, now);
  const out = Number(p.quantity) <= 0;
  const name = pick(lang, p.name, p.name_ar);

  return (
    <div style={{ position: 'relative' }}>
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
          opacity: out ? 0.7 : 1,
        }}
      >
        <img
          src={firstImage(p.images) || ''}
          alt={name}
          style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', background: theme.goldSoft, display: 'block' }}
        />
        <div style={{ padding: '12px 14px' }}>
          <b style={{ fontSize: 14, display: 'block' }}>{name}</b>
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
          {info.flash && info.endsAt && (
            <div style={{ marginTop: 4, fontSize: 12, color: '#b00', fontWeight: 600 }}>
              <Countdown endsAt={info.endsAt} lang={lang} />
            </div>
          )}
        </div>
      </Link>

      <FavButton productId={p.id} style={{ position: 'absolute', top: 8, insetInlineEnd: 8 }} />

      {info.flash && (
        <span
          style={{
            position: 'absolute',
            top: 8,
            insetInlineStart: 8,
            background: '#b00',
            color: '#fff',
            borderRadius: 999,
            padding: '3px 10px',
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          ⚡ {lang === 'ar' ? 'عرض خاطف' : 'Flash'}
        </span>
      )}
      {out && (
        <span
          style={{
            position: 'absolute',
            bottom: 70,
            insetInlineStart: 8,
            background: 'rgba(20,20,20,0.75)',
            color: '#fff',
            borderRadius: 999,
            padding: '3px 10px',
            fontSize: 11,
          }}
        >
          {lang === 'ar' ? 'نفد' : 'Sold out'}
        </span>
      )}
    </div>
  );
}
