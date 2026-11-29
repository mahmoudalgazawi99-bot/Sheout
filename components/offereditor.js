'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const DURATIONS = [
  [6, '6 ساعات'],
  [12, '12 ساعة'],
  [24, '24 ساعة'],
  [48, 'يومين'],
  [72, '3 أيام'],
  [168, 'أسبوع'],
];

async function api(body) {
  try {
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, error: data.error || '' };
  } catch {
    return { ok: false, error: 'مشكلة في الاتصال، حاول مرة أخرى' };
  }
}

export default function OfferEditor({ productId, price, active, flashPrice, endsLabel }) {
  const router = useRouter();
  const [fp, setFp] = useState(active && flashPrice ? String(flashPrice) : '');
  const [hours, setHours] = useState(24);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);

  async function start() {
    setBusy('start');
    setMsg(null);
    const r = await api({ action: 'set_offer', id: productId, flash_price: fp, hours });
    setBusy('');
    if (!r.ok) {
      setMsg({ ok: false, text: r.error || 'حدث خطأ' });
      return;
    }
    setMsg({ ok: true, text: 'تم تفعيل العرض الخاطف' });
    router.refresh();
  }

  async function stop() {
    if (!window.confirm('إيقاف العرض الخاطف؟')) return;
    setBusy('stop');
    setMsg(null);
    const r = await api({ action: 'clear_offer', id: productId });
    setBusy('');
    if (!r.ok) {
      setMsg({ ok: false, text: r.error || 'حدث خطأ' });
      return;
    }
    setFp('');
    setMsg({ ok: true, text: 'تم إيقاف العرض' });
    router.refresh();
  }

  const chip = (on) => ({
    padding: '6px 12px',
    borderRadius: 999,
    fontSize: 13,
    border: `1px solid ${on ? '#111' : '#ddd'}`,
    background: on ? '#111' : '#fff',
    color: on ? '#fff' : '#111',
    cursor: 'pointer',
  });

  return (
    <section style={{ border: '1px solid #eee', borderRadius: 12, padding: 12, marginBottom: 16, background: '#fff' }}>
      <h3 style={{ margin: '0 0 6px' }}>⚡ عرض خاطف</h3>
      <div style={{ fontSize: 12, color: '#777', marginBottom: 10, lineHeight: 1.7 }}>
        السعر الأصلي {Number(price).toFixed(2)} د.أ. بعد انتهاء المدة بيرجع السعر لحاله تلقائياً.
      </div>

      {active && (
        <div style={{ background: '#fff7e0', border: '1px solid #e2c36b', borderRadius: 10, padding: '8px 12px', fontSize: 14, marginBottom: 10 }}>
          العرض شغّال: <b>{Number(flashPrice).toFixed(2)} د.أ</b> · ينتهي {endsLabel}
          <div>
            <button
              type="button"
              onClick={stop}
              disabled={!!busy}
              style={{ marginTop: 6, border: 'none', background: 'none', color: '#b00', fontSize: 13, cursor: 'pointer', padding: 0 }}
            >
              {busy === 'stop' ? '...' : 'إيقاف العرض'}
            </button>
          </div>
        </div>
      )}

      <input
        type="number"
        inputMode="decimal"
        value={fp}
        onChange={(e) => setFp(e.target.value)}
        placeholder="سعر العرض د.أ"
        dir="ltr"
        style={{ padding: 10, borderRadius: 8, border: '1px solid #ddd', fontSize: 16, width: 160 }}
      />
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
        {DURATIONS.map(([h, label]) => (
          <button key={h} type="button" onClick={() => setHours(h)} style={chip(h === hours)}>
            {label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={start}
        disabled={!!busy}
        style={{
          marginTop: 12,
          padding: '10px 20px',
          borderRadius: 999,
          border: 'none',
          background: busy ? '#bbb' : '#b00',
          color: '#fff',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        {busy === 'start' ? 'جارٍ التفعيل...' : active ? 'تحديث العرض' : 'تفعيل العرض'}
      </button>
      {msg && <div style={{ fontSize: 13, marginTop: 8, color: msg.ok ? '#177a3c' : '#b00' }}>{msg.text}</div>}
    </section>
  );
}
