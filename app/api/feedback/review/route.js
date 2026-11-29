import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { clientKey, isLimited } from '@/lib/ratelimit';
import { uploadImages } from '@/lib/chatimages';

const fail = (message, status) => NextResponse.json({ error: message }, { status });

export async function POST(request) {
  if (await isLimited('review-ip:' + clientKey(request), 20, 600)) {
    return fail('محاولات كثيرة، جرّب بعد شوي', 429);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return fail('طلب غير صالح', 400);
  }

  const orderId = String(body.orderId || '');
  const productId = String(body.productId || '');
  const rating = Number(body.rating);
  const comment = String(body.comment || '').trim().slice(0, 400);
  const fit = ['small', 'true', 'large'].includes(body.fit) ? body.fit : null;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail('اختار عدد النجوم', 400);

  const { data: order } = await supabaseAdmin
    .from('orders')
    .select('id, customer_id, customers(name), sub_orders(status, order_items(product_id))')
    .eq('id', orderId)
    .maybeSingle();

  if (!order) return fail('الطلب غير موجود', 404);

  const delivered = (order.sub_orders ?? []).filter((s) => s.status === 'delivered');
  const owns = delivered.some((s) => (s.order_items ?? []).some((i) => i.product_id === productId));
  if (!owns) return fail('بتقدر تقيّم المنتج بعد ما تستلمه', 400);

  let photoUrl = null;
  if (body.photo) {
    try {
      const urls = await uploadImages(`review-${orderId}`, [body.photo], 1);
      photoUrl = urls[0] || null;
    } catch (e) {
      return fail(e.message || 'تعذّر رفع الصورة', 400);
    }
  }

  const first = String((order.customers && order.customers.name) || '').trim().split(/\s+/)[0];
  const displayName = (first || 'عميل').slice(0, 30);

  const row = {
    product_id: productId,
    order_id: order.id,
    customer_id: order.customer_id,
    display_name: displayName,
    rating,
    comment: comment || null,
  };
  if (fit) row.fit = fit;
  if (photoUrl) row.photo_url = photoUrl;

  const { error } = await supabaseAdmin.from('product_reviews').upsert(row, { onConflict: 'order_id,product_id' });

  if (error) return fail('تعذّر حفظ التقييم، حاول مرة أخرى', 500);
  return NextResponse.json({ ok: true });
}
