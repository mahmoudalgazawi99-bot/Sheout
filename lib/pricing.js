export function imageList(images) {
  if (!Array.isArray(images)) return [];
  return images
    .map((i) => (typeof i === 'string' ? i : i && i.url ? String(i.url) : null))
    .filter(Boolean);
}

export const firstImage = (images) => imageList(images)[0] || null;

export function flashActive(p, now = Date.now()) {
  if (!p || p.flash_price === null || p.flash_price === undefined || !p.flash_ends_at) return false;
  const end = new Date(p.flash_ends_at).getTime();
  return Number.isFinite(end) && end > now && Number(p.flash_price) > 0;
}

export function effectivePrice(p, now = Date.now()) {
  if (flashActive(p, now)) return Number(p.flash_price);
  return Number(p.sale_price || p.price);
}

export function priceInfo(p, now = Date.now()) {
  const flash = flashActive(p, now);
  const current = effectivePrice(p, now);
  const regular = Number(p.price);
  return {
    current,
    was: Number.isFinite(regular) && current < regular ? regular : null,
    flash,
    endsAt: flash ? p.flash_ends_at : null,
  };
}
