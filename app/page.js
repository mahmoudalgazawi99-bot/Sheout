import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import CartLink from '@/components/CartLink';
import LangToggle from '@/components/LangToggle';
import InstallPrompt from '@/components/InstallPrompt';
import ProductCard from '@/components/ProductCard';
import RecentlyViewed from '@/components/RecentlyViewed';
import { FavLink } from '@/components/FavButton';
import { getLang } from '@/lib/serverlang';
import { t } from '@/lib/i18n';
import { flashActive } from '@/lib/pricing';
import { theme } from '@/lib/theme';

export const dynamic = 'force-dynamic';

export const metadata = {
  icons: { apple: '/api/store/icon?size=180&variant=shop' },
  appleWebApp: { capable: true, title: 'Sheout', statusBarStyle: 'default' },
};

export const viewport = {
  themeColor: '#faf6ef',
};

const CATEGORIES = ['Women', 'Men', 'Kids', 'Shoes', 'Sports', 'Accessories'];

function SectionTitle({ children }) {
  return (
    <div style={{ margin: '28px 0 14px' }}>
      <h2 style={{ fontFamily: theme.serif, fontSize: 24, fontWeight: 600, margin: 0 }}>{children}</h2>
      <div style={{ width: 36, height: 3, background: theme.gold, borderRadius: 2, marginTop: 6 }} />
    </div>
  );
}

function Grid({ products, lang, now }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
      {products.map((p) => (
        <ProductCard key={p.id} p={p} lang={lang} now={now} />
      ))}
    </div>
  );
}

export default async function Home() {
  const lang = await getLang();
  const now = Date.now();

  const [newRes, saleRes, flashRes] = await Promise.all([
    supabase
      .from('products')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(8),
    supabase
      .from('products')
      .select('*')
      .eq('status', 'active')
      .not('sale_price', 'is', null)
      .order('created_at', { ascending: false })
      .limit(12),
    supabase.from('products').select('*').eq('status', 'active').not('flash_price', 'is', null).limit(30),
  ]);

  const newProducts = newRes.data ?? [];
  const flash = (flashRes.error ? [] : flashRes.data ?? [])
    .filter((p) => flashActive(p, now))
    .sort((a, b) => new Date(a.flash_ends_at) - new Date(b.flash_ends_at));
  const flashIds = new Set(flash.map((p) => p.id));
  const sale = (saleRes.data ?? []).filter((p) => !flashIds.has(p.id));
  const offers = [...flash, ...sale].slice(0, 8);
  const hasError = newRes.error || saleRes.error;

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 0 4px' }}>
        <div>
          <h1 style={{ fontFamily: theme.serif, letterSpacing: 6, fontSize: 30, margin: 0, fontWeight: 600 }}>SHEOUT</h1>
          <div style={{ fontSize: 12, color: theme.muted, marginTop: 2 }}>
            {lang === 'ar' ? 'أزياء عصرية من الأردن' : 'Modern fashion from Jordan'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <LangToggle />
          <FavLink />
          <CartLink />
        </div>
      </div>

      <InstallPrompt lang={lang} />

      <form action="/search" method="GET" style={{ marginTop: 16 }}>
        <input
          name="q"
          placeholder={lang === 'ar' ? 'ابحث عن منتج...' : 'Search products...'}
          style={{
            width: '100%',
            padding: '14px 18px',
            borderRadius: 999,
            border: `1px solid ${theme.line}`,
            background: theme.card,
            boxShadow: theme.shadow,
            fontSize: 16,
            outline: 'none',
          }}
        />
      </form>

      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '14px 0 4px' }}>
        {CATEGORIES.map((c) => (
          <Link
            key={c}
            href={`/search?category=${c}`}
            style={{
              background: theme.ink,
              color: theme.bg,
              padding: '9px 18px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 500,
              whiteSpace: 'nowrap',
              textDecoration: 'none',
            }}
          >
            {t(lang, c)}
          </Link>
        ))}
      </div>

      {hasError && <p style={{ color: '#b00' }}>{t(lang, 'loadError')}</p>}

      {offers.length > 0 && (
        <>
          <SectionTitle>{lang === 'ar' ? (flash.length > 0 ? '⚡ عروض خاصة' : 'عروض خاصة') : flash.length > 0 ? '⚡ Special Offers' : 'Special Offers'}</SectionTitle>
          <Grid products={offers} lang={lang} now={now} />
        </>
      )}

      <SectionTitle>{t(lang, 'newArrivals')}</SectionTitle>
      <Grid products={newProducts} lang={lang} now={now} />

      <RecentlyViewed lang={lang} />
    </main>
  );
}
