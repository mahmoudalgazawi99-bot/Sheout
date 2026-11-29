import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { clientKey, isLimited } from '@/lib/ratelimit';
import { firstImage } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (await isLimited('byids:' + clientKey(request), 60, 60)) {
    return NextResponse.json({ products: [] }, { status: 429 });
  }

  const url = new URL(request.url);
  const ids = String(url.searchParams.get('ids') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^[0-9a-f-]{36}$/i.test(s))
    .slice(0, 40);

  if (ids.length === 0) return NextResponse.json({ products: [] });

  const { data } = await supabaseAdmin.from('products').select('*').in('id', ids).eq('status', 'active');
  const order = new Map(ids.map((id, i) => [id, i]));

  const products = (data ?? [])
    .sort((a, b) => order.get(a.id) - order.get(b.id))
    .map((p) => ({
      id: p.id,
      name: p.name,
      name_ar: p.name_ar,
      price: p.price,
      sale_price: p.sale_price,
      flash_price: p.flash_price ?? null,
      flash_ends_at: p.flash_ends_at ?? null,
      quantity: p.quantity,
      image: firstImage(p.images),
    }));

  return NextResponse.json({ products });
}
