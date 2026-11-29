import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import CartLink from '@/components/CartLink';
import LangToggle from '@/components/LangToggle';
import ProductCard from '@/components/ProductCard';
import { FavLink } from '@/components/FavButton';
import { getLang } from '@/lib/serverlang';
import { t, sizeLabel, colorLabel } from '@/lib/i18n';
import { priceInfo } from '@/lib/pricing';
import { toList } from '@/lib/variants';
import { theme } from '@/lib/theme';

export const dynamic = 'force-dynamic';

const CATEGORIES = ['Women', 'Men', 'Kids', 'Shoes', 'Sports', 'Accessories'];
const SORTS = ['new', 'price_asc', 'price_desc', 'discount'];

const first = (v) => (Array.isArray(v) ? v[0] : v);

function topValues(lists, limit = 24) {
  const count = {};
  lists.forEach((arr) =>
    arr.forEach((x) => {
      if (x) count[x] = (count[x] || 0) + 1;
    })
  );
  return Object.keys(count)
    .sort((a, b) => count[b] - count[a])
    .slice(0, limit);
}

export default async function SearchPage({ searchParams }) {
  const lang = await getLang();
  const ar = lang === 'ar';
  const now = Date.now();
  const sp = await searchParams;

  const q = String(first(sp?.q) || '').trim().slice(0, 50);
  const category = CATEGORIES.includes(first(sp?.category)) ? first(sp?.category) : '';
  const sort = SORTS.includes(first(sp?.sort)) ? first(sp?.sort) : 'new';
  const minP = Number(first(sp?.min));
  const maxP = Number(first(sp?.max));
  const hasMin = String(first(sp?.min) || '').trim() !== '' && Number.isFinite(minP);
  const hasMax = String(first(sp?.max) || '').trim() !== '' && Number.isFinite(maxP);
  const size = String(first(sp?.size) || '').slice(0, 30);
  const color = String(first(sp?.color) || '').slice(0, 30);
  const stock = first(sp?.stock) === '1';
  const pattern = `%${q.replace(/[%_\\,()]/g, ' ')}%`;

  let query = supabase
    .from('products')
    .select('*')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(120);
  if (category) query = query.eq('category', category);
  if (q) query = query.or(`name.ilike.${pattern},name_ar.ilike.${pattern}`);

  const { data } = await query;
  const all = data ?? [];

  const variantsBy = {};
  if (all.length > 0) {
    try {
      const { data: vr } = await supabaseAdmin
        .from('product_variants')
        .select('product_id, size, color, quantity')
        .in(
          'product_id',
          all.map((p) => p.id)
        );
      (vr ?? []).forEach((v) => {
        if (!variantsBy[v.product_id]) variantsBy[v.product_id] = [];
        variantsBy[v.product_id].push(v);
      });
    } catch {}
  }

  const sizeOptions = topValues(all.map((p) => toList(p.sizes)));
  const colorOptions = topValues(all.map((p) => toList(p.colors)));

  function matches(p) {
    const info = priceInfo(p, now);
    if (hasMin && info.current < minP) return false;
    if (hasMax && info.current > maxP) return false;
    if (stock && Number(p.quantity) <= 0) return false;
    if (size || color) {
      const vs = variantsBy[p.id];
      if (vs && vs.length > 0) {
        return vs.some((v) => Number(v.quantity) > 0 && (!size || v.size === size) && (!color || v.color === color));
      }
      if (size && !toList(p.sizes).includes(size)) return false;
      if (color && !toList(p.colors).includes(color)) return false;
    }
    return true;
  }

  const discount = (p) => {
    const info = priceInfo(p, now);
    return info.was ? (info.was - info.current) / info.was : 0;
  };

  let products = all.filter(matches);
  if (sort === 'price_asc') products = products.slice().sort((a, b) => priceInfo(a, now).current - priceInfo(b, now).current);
  else if (sort === 'price_desc') products = products.slice().sort((a, b) => priceInfo(b, now).current - priceInfo(a, now).current);
  else if (sort === 'discount') products = products.slice().sort((a, b) => discount(b) - discount(a));

  const active = [];
  if (sort !== 'new') active.push(ar ? { new: '', price_asc: 'السعر: الأقل', price_desc: 'السعر: الأعلى', discount: 'أكبر خصم' }[sort] : { price_asc: 'Price: low', price_desc: 'Price: high', discount: 'Biggest discount' }[sort]);
  if (hasMin) active.push(`${ar ? 'من' : 'From'} ${minP}`);
  if (hasMax) active.push(`${ar ? 'إلى' : 'To'} ${maxP}`);
  if (size) active.push(sizeLabel(lang, size));
  if (color) active.push(colorLabel(lang, color));
  if (stock) active.push(ar ? 'المتوفر فقط' : 'In stock');

  const clearHref = `/search?${new URLSearchParams({ ...(q ? { q } : {}), ...(category ? { category } : {}) }).toString()}`;

  const title = category ? t(lang, category) : q ? `${t(lang, 'resultsFor')} "${q}"` : t(lang, 'allProducts');

  const field = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 10,
    border: `1px solid ${theme.line}`,
    background: theme.card,
    fontSize: 15,
    marginTop: 6,
    boxSizing: 'border-box',
  };
  const lab = { fontSize: 13, fontWeight: 600, display: 'block' };

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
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

      <form action="/search" method="GET" style={{ marginTop: 14 }}>
        {category && <input type="hidden" name="category" value={category} />}
        <input
          name="q"
          defaultValue={q}
          placeholder={ar ? 'ابحث عن منتج...' : 'Search products...'}
          style={{
            width: '100%',
            padding: '14px 18px',
            borderRadius: 999,
            border: `1px solid ${theme.line}`,
            background: theme.card,
            boxShadow: theme.shadow,
            fontSize: 16,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      </form>

      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '14px 0 4px' }}>
        {CATEGORIES.map((c) => (
          <Link
            key={c}
            href={`/search?category=${c}`}
            style={{
              background: c === category ? theme.ink : theme.card,
              color: c === category ? theme.gold : theme.ink,
              border: `1px solid ${c === category ? theme.ink : theme.line}`,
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

      <div style={{ margin: '18px 0 12px' }}>
        <h2 style={{ fontFamily: theme.serif, fontSize: 24, fontWeight: 600, margin: 0 }}>{title}</h2>
        <div style={{ width: 36, height: 3, background: theme.gold, borderRadius: 2, marginTop: 6 }} />
      </div>

      <details
        open={active.length > 0}
        style={{ background: theme.card, border: `1px solid ${theme.line}`, borderRadius: theme.radius, padding: '10px 14px', marginBottom: 12 }}
      >
        <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 14 }}>
          {ar ? 'فلترة وترتيب' : 'Filter & sort'}
          {active.length > 0 ? ` (${active.length})` : ''}
        </summary>

        <form action="/search" method="GET" style={{ marginTop: 10 }}>
          {q && <input type="hidden" name="q" value={q} />}
          {category && <input type="hidden" name="category" value={category} />}

          <label style={lab}>
            {ar ? 'الترتيب' : 'Sort by'}
            <select name="sort" defaultValue={sort} style={field}>
              <option value="new">{ar ? 'الأحدث' : 'Newest'}</option>
              <option value="price_asc">{ar ? 'السعر: الأقل أولاً' : 'Price: low to high'}</option>
              <option value="price_desc">{ar ? 'السعر: الأعلى أولاً' : 'Price: high to low'}</option>
              <option value="discount">{ar ? 'أكبر خصم' : 'Biggest discount'}</option>
            </select>
          </label>

          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <label style={{ ...lab, flex: 1 }}>
              {ar ? 'السعر من' : 'Min price'}
              <input name="min" type="number" inputMode="decimal" min="0" defaultValue={hasMin ? minP : ''} dir="ltr" style={field} />
            </label>
            <label style={{ ...lab, flex: 1 }}>
              {ar ? 'إلى' : 'Max price'}
              <input name="max" type="number" inputMode="decimal" min="0" defaultValue={hasMax ? maxP : ''} dir="ltr" style={field} />
            </label>
          </div>

          {sizeOptions.length > 0 && (
            <label style={{ ...lab, marginTop: 12 }}>
              {ar ? 'المقاس' : 'Size'}
              <select name="size" defaultValue={size} style={field}>
                <option value="">{ar ? 'الكل' : 'All'}</option>
                {sizeOptions.map((s) => (
                  <option key={s} value={s}>
                    {sizeLabel(lang, s)}
                  </option>
                ))}
              </select>
            </label>
          )}

          {colorOptions.length > 0 && (
            <label style={{ ...lab, marginTop: 12 }}>
              {ar ? 'اللون' : 'Color'}
              <select name="color" defaultValue={color} style={field}>
                <option value="">{ar ? 'الكل' : 'All'}</option>
                {colorOptions.map((c) => (
                  <option key={c} value={c}>
                    {colorLabel(lang, c)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 14, fontSize: 14 }}>
            <input type="checkbox" name="stock" value="1" defaultChecked={stock} style={{ width: 20, height: 20 }} />
            {ar ? 'المتوفر فقط' : 'In stock only'}
          </label>

          <button
            type="submit"
            style={{
              width: '100%',
              marginTop: 14,
              padding: 12,
              borderRadius: 999,
              border: 'none',
              background: theme.ink,
              color: theme.gold,
              fontWeight: 600,
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            {ar ? 'تطبيق' : 'Apply'}
          </button>
        </form>
      </details>

      {active.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
          {active.map((a, i) => (
            <span key={i} style={{ background: theme.goldSoft, borderRadius: 999, padding: '4px 12px', fontSize: 12 }}>
              {a}
            </span>
          ))}
          <Link href={clearHref} style={{ fontSize: 12, color: '#b00' }}>
            {ar ? 'مسح الكل' : 'Clear all'}
          </Link>
        </div>
      )}

      <h3 style={{ fontFamily: theme.serif, margin: '0 0 10px' }}>
        {t(lang, 'products')} ({products.length})
      </h3>
      {products.length === 0 && <p style={{ color: theme.muted }}>{t(lang, 'noResults')}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
        {products.map((p) => (
          <ProductCard key={p.id} p={p} lang={lang} now={now} />
        ))}
      </div>
    </main>
  );
}
