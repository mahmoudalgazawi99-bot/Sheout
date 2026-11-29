import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import AddToCart from '@/components/AddToCart';
import CartLink from '@/components/CartLink';
import LangToggle from '@/components/LangToggle';
import ProductGallery from '@/components/ProductGallery';
import SizeGuide from '@/components/sizeguide';
import ProductCard from '@/components/ProductCard';
import Countdown from '@/components/Countdown';
import RecentlyViewed, { TrackView } from '@/components/RecentlyViewed';
import FavButton, { FavLink } from '@/components/FavButton';
import { getLang } from '@/lib/serverlang';
import { t, money, pick } from '@/lib/i18n';
import { toDate } from '@/lib/analytics';
import { stars } from '@/lib/feedback';
import { SITE_URL } from '@/lib/site';
import { FREE_DELIVERY_FROM } from '@/lib/shipping';
import { priceInfo, imageList } from '@/lib/pricing';
import { toList } from '@/lib/variants';
import { theme } from '@/lib/theme';

export const dynamic = 'force-dynamic';

const FIT_LABEL = {
  ar: { small: 'صغير', true: 'مظبوط', large: 'كبير' },
  en: { small: 'Runs small', true: 'True to size', large: 'Runs large' },
};

export async function generateMetadata({ params }) {
  const { id } = await params;
  const lang = await getLang();
  const { data: p } = await supabase.from('products').select('*').eq('id', id).maybeSingle();

  if (!p || p.status !== 'active') return { title: 'SHEOUT' };

  const name = pick(lang, p.name, p.name_ar);
  const img = imageList(p.images)[0];
  const desc = [
    money(lang, priceInfo(p).current),
    p.description ? String(p.description).slice(0, 120) : lang === 'ar' ? 'أزياء عصرية من الأردن' : 'Modern fashion from Jordan',
  ].join(' · ');
  const title = `${name} | SHEOUT`;
  const url = `${SITE_URL}/products/${p.id}`;

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: desc,
      url,
      siteName: 'SHEOUT',
      type: 'website',
      locale: lang === 'ar' ? 'ar_JO' : 'en_US',
      images: img ? [{ url: img, alt: name }] : [],
    },
    twitter: {
      card: img ? 'summary_large_image' : 'summary',
      title,
      description: desc,
      images: img ? [img] : [],
    },
  };
}

export default async function ProductPage({ params }) {
  const lang = await getLang();
  const ar = lang === 'ar';
  const now = Date.now();
  const { id } = await params;

  const { data: product } = await supabase.from('products').select('*').eq('id', id).maybeSingle();

  const wrap = { maxWidth: 720, margin: '0 auto', padding: 16 };
  const topBar = (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <Link href="/" style={{ color: theme.ink, textDecoration: 'none', fontSize: 14 }}>
        {ar ? '→ ' : '← '}
        {t(lang, 'backTo')}
      </Link>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <LangToggle />
        <FavLink />
        <CartLink />
      </div>
    </div>
  );

  if (!product || product.status !== 'active') {
    return (
      <main style={wrap}>
        {topBar}
        <h2 style={{ fontFamily: theme.serif }}>{t(lang, 'productNotFound')}</h2>
      </main>
    );
  }

  let variants = [];
  try {
    const { data: vr } = await supabaseAdmin
      .from('product_variants')
      .select('size, color, quantity')
      .eq('product_id', id);
    variants = (vr ?? []).map((v) => ({
      size: v.size || '',
      color: v.color || '',
      quantity: Number(v.quantity) || 0,
    }));
  } catch {}

  let reviews = [];
  try {
    let res = await supabaseAdmin
      .from('product_reviews')
      .select('rating, comment, display_name, created_at, fit, photo_url')
      .eq('product_id', id)
      .eq('status', 'visible')
      .order('created_at', { ascending: false })
      .limit(100);
    if (res.error) {
      res = await supabaseAdmin
        .from('product_reviews')
        .select('rating, comment, display_name, created_at')
        .eq('product_id', id)
        .eq('status', 'visible')
        .order('created_at', { ascending: false })
        .limit(100);
    }
    reviews = res.data ?? [];
  } catch {}

  const reviewCount = reviews.length;
  const avg = reviewCount ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviewCount) * 10) / 10 : 0;

  const fitVotes = reviews.filter((r) => r.fit && FIT_LABEL.ar[r.fit]);
  const fitTotal = fitVotes.length;
  const cnt = { small: 0, true: 0, large: 0 };
  fitVotes.forEach((r) => {
    cnt[r.fit] += 1;
  });
  const pct = (n) => Math.round((n / Math.max(1, fitTotal)) * 100);
  let fitText = '';
  if (fitTotal >= 3) {
    const top = ['true', 'small', 'large'].sort((a, b) => cnt[b] - cnt[a])[0];
    if (top === 'true') {
      fitText = ar ? `${pct(cnt.true)}% قالوا المقاس مظبوط` : `${pct(cnt.true)}% say it fits true to size`;
    } else if (top === 'small') {
      fitText = ar
        ? `${pct(cnt.small)}% قالوا المقاس صغير، فكّر تاخد مقاس أكبر`
        : `${pct(cnt.small)}% say it runs small, consider sizing up`;
    } else {
      fitText = ar
        ? `${pct(cnt.large)}% قالوا المقاس كبير، فكّر تاخد مقاس أصغر`
        : `${pct(cnt.large)}% say it runs large, consider sizing down`;
    }
  }
  const photoReviews = reviews.filter((r) => r.photo_url).slice(0, 8);

  let similar = [];
  try {
    const { data: sm } = await supabase
      .from('products')
      .select('*')
      .eq('status', 'active')
      .eq('category', product.category)
      .neq('id', id)
      .order('created_at', { ascending: false })
      .limit(12);
    similar = (sm ?? []).filter((p) => Number(p.quantity) > 0).slice(0, 6);
  } catch {}

  const info = priceInfo(product, now);
  const images = imageList(product.images);
  const sizes = toList(product.sizes);
  const colors = toList(product.colors);
  const inStock = Number(product.quantity) > 0;
  const productName = pick(lang, product.name, product.name_ar);

  return (
    <main style={wrap}>
      <TrackView productId={product.id} />
      {topBar}

      <ProductGallery images={images} video={product.video_url || ''} alt={productName} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <h1 style={{ fontFamily: theme.serif, fontSize: 28, fontWeight: 600, margin: '18px 0 4px' }}>{productName}</h1>
        <div style={{ marginTop: 18 }}>
          <FavButton productId={product.id} style={{ border: `1px solid ${theme.line}` }} />
        </div>
      </div>

      {reviewCount > 0 && (
        <div style={{ fontSize: 14, marginBottom: 6 }}>
          <span style={{ color: theme.gold }}>★</span> <b>{avg}</b>{' '}
          <span style={{ color: theme.muted }}>
            ({reviewCount} {ar ? 'تقييم' : reviewCount === 1 ? 'review' : 'reviews'})
          </span>
        </div>
      )}

      <div style={{ fontSize: 22 }}>
        {info.was ? (
          <>
            <b style={{ color: theme.gold }}>{money(lang, info.current)}</b>{' '}
            <s style={{ color: theme.muted, fontSize: 15 }}>{money(lang, info.was)}</s>
          </>
        ) : (
          <b>{money(lang, info.current)}</b>
        )}
      </div>

      {info.flash && info.endsAt && (
        <div
          style={{
            marginTop: 8,
            display: 'inline-block',
            background: '#fdeeee',
            color: '#b00',
            borderRadius: 999,
            padding: '6px 14px',
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          ⚡ {ar ? 'عرض خاطف' : 'Flash offer'} · <Countdown endsAt={info.endsAt} lang={lang} />
        </div>
      )}

      <div style={{ marginTop: 8, fontSize: 13, color: inStock ? '#177a3c' : '#b00' }}>
        {inStock ? t(lang, 'inStock') : t(lang, 'outOfStock')}
      </div>

      <div
        style={{
          marginTop: 10,
          display: 'inline-block',
          background: theme.goldSoft,
          borderRadius: 999,
          padding: '6px 14px',
          fontSize: 13,
        }}
      >
        🚚{' '}
        {ar
          ? `توصيل مجاني للطلبات فوق ${money(lang, FREE_DELIVERY_FROM)}`
          : `Free delivery on orders over ${money(lang, FREE_DELIVERY_FROM)}`}
      </div>

      {product.description && (
        <p style={{ lineHeight: 1.7, color: '#3a362f', marginTop: 14 }}>{product.description}</p>
      )}

      {fitText && (
        <div
          style={{
            marginTop: 16,
            background: theme.card,
            border: `1px solid ${theme.line}`,
            borderRadius: theme.radius,
            padding: 14,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 15 }}>📐 {fitText}</div>
          <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 10, background: theme.line }}>
            <div style={{ width: `${pct(cnt.small)}%`, background: '#e0a458' }} />
            <div style={{ width: `${pct(cnt.true)}%`, background: '#177a3c' }} />
            <div style={{ width: `${pct(cnt.large)}%`, background: '#5b7db1' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: theme.muted, marginTop: 6 }}>
            <span>
              {FIT_LABEL[ar ? 'ar' : 'en'].small} {pct(cnt.small)}%
            </span>
            <span>
              {FIT_LABEL[ar ? 'ar' : 'en'].true} {pct(cnt.true)}%
            </span>
            <span>
              {FIT_LABEL[ar ? 'ar' : 'en'].large} {pct(cnt.large)}%
            </span>
          </div>
          <div style={{ fontSize: 11, color: theme.muted, marginTop: 6 }}>
            {ar ? `من ${fitTotal} آراء مشترين` : `Based on ${fitTotal} buyer opinions`}
          </div>
        </div>
      )}

      <SizeGuide guide={product.size_guide} modelInfo={product.model_info} lang={lang} />

      <AddToCart
        product={{
          id: product.id,
          name: product.name,
          nameAr: product.name_ar || '',
          price: info.current,
          image: images[0] || '',
          quantity: product.quantity,
        }}
        sizes={sizes}
        colors={colors}
        variants={variants}
      />

      <div style={{ margin: '30px 0 12px' }}>
        <h2 style={{ fontFamily: theme.serif, fontSize: 22, fontWeight: 600, margin: 0 }}>
          {ar ? 'تقييمات العملاء' : 'Customer reviews'}
        </h2>
        <div style={{ width: 36, height: 3, background: theme.gold, borderRadius: 2, marginTop: 6 }} />
      </div>

      {photoReviews.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{ar ? 'صور من العملاء' : 'Photos from customers'}</div>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
            {photoReviews.map((r, i) => (
              <a key={i} href={r.photo_url} target="_blank" rel="noreferrer" style={{ flex: '0 0 auto' }}>
                <img
                  src={r.photo_url}
                  alt=""
                  style={{ width: 84, height: 100, objectFit: 'cover', borderRadius: 10, background: theme.goldSoft, display: 'block' }}
                />
              </a>
            ))}
          </div>
        </div>
      )}

      {reviewCount === 0 && (
        <p style={{ color: theme.muted, fontSize: 14 }}>
          {ar ? 'ما في تقييمات لسا. التقييم متاح للي استلم المنتج.' : 'No reviews yet. Reviews are open to customers who received this product.'}
        </p>
      )}

      {reviews.slice(0, 10).map((r, i) => {
        const d = toDate(r.created_at);
        return (
          <div
            key={i}
            style={{
              background: theme.card,
              border: `1px solid ${theme.line}`,
              borderRadius: theme.radius,
              padding: 12,
              marginBottom: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
              <b style={{ fontSize: 14 }}>{r.display_name}</b>
              <span style={{ fontSize: 12, color: theme.muted }}>
                {d ? d.toLocaleDateString(ar ? 'ar-JO' : 'en-GB', { timeZone: 'Asia/Amman', dateStyle: 'medium' }) : ''}
              </span>
            </div>
            <div style={{ color: theme.gold, fontSize: 18, marginTop: 2 }}>{stars(r.rating)}</div>
            {r.fit && FIT_LABEL.ar[r.fit] ? (
              <span style={{ display: 'inline-block', background: theme.goldSoft, borderRadius: 999, padding: '2px 10px', fontSize: 12, marginTop: 2 }}>
                {ar ? 'المقاس:' : 'Fit:'} {FIT_LABEL[ar ? 'ar' : 'en'][r.fit]}
              </span>
            ) : null}
            {r.comment ? <div style={{ fontSize: 14, lineHeight: 1.7, marginTop: 4 }}>{r.comment}</div> : null}
            {r.photo_url ? (
              <a href={r.photo_url} target="_blank" rel="noreferrer">
                <img
                  src={r.photo_url}
                  alt=""
                  style={{ width: 96, height: 116, objectFit: 'cover', borderRadius: 10, marginTop: 8, background: theme.goldSoft }}
                />
              </a>
            ) : null}
            <div style={{ fontSize: 11, color: '#177a3c', marginTop: 4 }}>
              {ar ? '✓ مشتري موثّق' : '✓ Verified purchase'}
            </div>
          </div>
        );
      })}

      {similar.length > 0 && (
        <>
          <div style={{ margin: '30px 0 12px' }}>
            <h2 style={{ fontFamily: theme.serif, fontSize: 22, fontWeight: 600, margin: 0 }}>
              {ar ? 'قد يعجبك' : 'You may also like'}
            </h2>
            <div style={{ width: 36, height: 3, background: theme.gold, borderRadius: 2, marginTop: 6 }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
            {similar.map((p) => (
              <ProductCard key={p.id} p={p} lang={lang} now={now} />
            ))}
          </div>
        </>
      )}

      <RecentlyViewed lang={lang} exclude={product.id} />
    </main>
  );
}
