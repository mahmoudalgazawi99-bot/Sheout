'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { theme } from '@/lib/theme';
import { COMPLAINT_TYPES } from '@/lib/feedback';

async function post(url, body) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, error: data.error || '' };
  } catch {
    return { ok: false, error: '' };
  }
}

function shrink(file, maxDim = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('bad image'));
    };
    img.src = url;
  });
}

const field = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: `1px solid ${theme.line}`,
  background: theme.card,
  fontSize: 15,
  marginTop: 8,
  boxSizing: 'border-box',
};

const primary = (busy) => ({
  width: '100%',
  marginTop: 10,
  padding: 12,
  borderRadius: 999,
  border: 'none',
  background: busy ? '#bbb' : theme.ink,
  color: busy ? '#fff' : theme.gold,
  fontWeight: 600,
  fontSize: 15,
  cursor: 'pointer',
});

const FITS = [
  ['small', 'صغير', 'Runs small'],
  ['true', 'مظبوط', 'True to size'],
  ['large', 'كبير', 'Runs large'],
];

export function ReviewForm({ orderId, productId, existing, lang }) {
  const ar = lang === 'ar';
  const router = useRouter();
  const [rating, setRating] = useState(existing ? existing.rating : 0);
  const [comment, setComment] = useState(existing && existing.comment ? existing.comment : '');
  const [fit, setFit] = useState(existing && existing.fit ? existing.fit : '');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function onPhoto(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      setPhoto(await shrink(f));
    } catch {
      setError(ar ? 'تعذّر قراءة الصورة' : 'Could not read the image');
    }
  }

  async function save() {
    if (!rating) {
      setError(ar ? 'اختار عدد النجوم' : 'Choose a rating');
      return;
    }
    setBusy(true);
    setError('');
    setMsg('');
    const r = await post('/api/feedback/review', { orderId, productId, rating, comment, fit, photo });
    setBusy(false);
    if (!r.ok) {
      setError(ar ? r.error || 'تعذّر الإرسال، حاول مرة أخرى' : 'Could not send, please try again.');
      return;
    }
    setPhoto('');
    setMsg(ar ? 'شكراً لتقييمك' : 'Thanks for your review');
    router.refresh();
  }

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', gap: 4 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => {
              setRating(n);
              setMsg('');
            }}
            aria-label={`${n}`}
            style={{
              border: 'none',
              background: 'none',
              fontSize: 28,
              lineHeight: 1,
              cursor: 'pointer',
              color: n <= rating ? theme.gold : theme.line,
              padding: 2,
            }}
          >
            ★
          </button>
        ))}
      </div>

      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 10 }}>
        {ar ? 'كيف كان المقاس؟ (اختياري)' : 'How was the fit? (optional)'}
      </div>
      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
        {FITS.map(([k, a, e]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFit(fit === k ? '' : k)}
            style={{
              flex: 1,
              padding: '8px 4px',
              borderRadius: 999,
              fontSize: 13,
              border: `1px solid ${fit === k ? theme.ink : theme.line}`,
              background: fit === k ? theme.ink : theme.card,
              color: fit === k ? theme.gold : theme.ink,
              cursor: 'pointer',
            }}
          >
            {ar ? a : e}
          </button>
        ))}
      </div>

      <input
        value={comment}
        maxLength={400}
        placeholder={ar ? 'اكتب تعليقك (اختياري)' : 'Write a comment (optional)'}
        onChange={(e) => setComment(e.target.value)}
        style={field}
      />

      <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'center' }}>
        {photo ? (
          <div style={{ position: 'relative' }}>
            <img src={photo} alt="" style={{ width: 64, height: 76, objectFit: 'cover', borderRadius: 10 }} />
            <button
              type="button"
              onClick={() => setPhoto('')}
              aria-label="remove"
              style={{
                position: 'absolute',
                top: -6,
                insetInlineEnd: -6,
                width: 22,
                height: 22,
                borderRadius: '50%',
                border: 'none',
                background: '#b00',
                color: '#fff',
                fontSize: 14,
                lineHeight: '22px',
                padding: 0,
                cursor: 'pointer',
              }}
            >
              ×
            </button>
          </div>
        ) : (
          <label
            style={{
              display: 'inline-block',
              padding: '8px 14px',
              borderRadius: 999,
              border: `1px dashed ${theme.muted}`,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            {ar ? '+ أضف صورة (اختياري)' : '+ Add a photo (optional)'}
            <input type="file" accept="image/*" onChange={onPhoto} style={{ display: 'none' }} />
          </label>
        )}
      </div>

      <button type="button" onClick={save} disabled={busy} style={primary(busy)}>
        {busy
          ? ar
            ? 'جارٍ الإرسال...'
            : 'Sending...'
          : existing
            ? ar
              ? 'تعديل التقييم'
              : 'Update review'
            : ar
              ? 'إرسال التقييم'
              : 'Send review'}
      </button>
      {msg && <p style={{ color: '#177a3c', fontSize: 13, margin: '8px 0 0' }}>{msg}</p>}
      {error && <p style={{ color: '#b00', fontSize: 13, margin: '8px 0 0' }}>{error}</p>}
    </div>
  );
}

export function ComplaintForm({ orderId, products, lang }) {
  const ar = lang === 'ar';
  const router = useRouter();
  const [type, setType] = useState('quality');
  const [productId, setProductId] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function send() {
    setBusy(true);
    setError('');
    setMsg('');
    const r = await post('/api/feedback/complaint', { orderId, type, productId, message });
    setBusy(false);
    if (!r.ok) {
      setError(ar ? r.error || 'تعذّر الإرسال، حاول مرة أخرى' : 'Could not send, please try again.');
      return;
    }
    setMessage('');
    setMsg(ar ? 'وصلتنا شكواك، رح نتواصل معك قريباً' : 'We received your complaint and will contact you soon');
    router.refresh();
  }

  return (
    <div>
      <select value={type} onChange={(e) => setType(e.target.value)} style={field}>
        {COMPLAINT_TYPES.map(([k, a, e]) => (
          <option key={k} value={k}>
            {ar ? a : e}
          </option>
        ))}
      </select>
      {products.length > 0 && (
        <select value={productId} onChange={(e) => setProductId(e.target.value)} style={field}>
          <option value="">{ar ? 'المنتج المعني (اختياري)' : 'Related product (optional)'}</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      )}
      <textarea
        value={message}
        maxLength={500}
        rows={4}
        placeholder={ar ? 'اكتب تفاصيل الشكوى' : 'Describe the problem'}
        onChange={(e) => setMessage(e.target.value)}
        style={{ ...field, resize: 'vertical' }}
      />
      <button type="button" onClick={send} disabled={busy} style={primary(busy)}>
        {busy ? (ar ? 'جارٍ الإرسال...' : 'Sending...') : ar ? 'إرسال الشكوى' : 'Send complaint'}
      </button>
      {msg && <p style={{ color: '#177a3c', fontSize: 13, margin: '8px 0 0' }}>{msg}</p>}
      {error && <p style={{ color: '#b00', fontSize: 13, margin: '8px 0 0' }}>{error}</p>}
    </div>
  );
}
