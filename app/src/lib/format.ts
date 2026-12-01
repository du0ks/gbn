const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const weekdays = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export const monthName = (m: number) => months[m - 1];

/** Yerel tarihi YYYY-MM-DD olarak verir (UTC kaymasını önler) */
export function today(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function parseDate(s: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(s);
}

export function formatDate(s: string, opts: { weekday?: boolean; year?: boolean } = {}): string {
  const d = parseDate(s);
  let out = `${d.getDate()} ${months[d.getMonth()]}`;
  if (opts.year !== false) out += ` ${d.getFullYear()}`;
  if (opts.weekday) out += `, ${weekdays[d.getDay()]}`;
  return out;
}

export function formatShort(s: string): string {
  const d = parseDate(s);
  return `${d.getDate()} ${months[d.getMonth()].slice(0, 3)}`;
}

export function relativeTime(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'az önce';
  if (diff < 3600) return `${Math.floor(diff / 60)} dk önce`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} sa önce`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} gün önce`;
  return formatDate(iso, { year: false });
}

export const tl = (n: number) =>
  new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(n);

export const tlCompact = (n: number) =>
  n >= 1_000_000
    ? `₺${(n / 1_000_000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} mn`
    : n >= 1000
      ? `₺${Math.round(n / 1000).toLocaleString('tr-TR')} bin`
      : tl(n);

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toLocaleUpperCase('tr'))
    .join('');
}

export const firstName = (name: string) => name.split(/\s+/)[0] ?? name;

/** "+90 532 111 22 33" → "905321112233" (wa.me ve tel: için) */
export function phoneDigits(phone: string): string {
  let d = phone.replace(/\D/g, '');
  if (d.startsWith('0')) d = '90' + d.slice(1);
  else if (d.length === 10) d = '90' + d;
  return d;
}

/** Doğum gününe kalan gün (0 = bugün). */
export function daysUntilBirthday(birthday: string, from = new Date()): number {
  const b = parseDate(birthday);
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let next = new Date(from.getFullYear(), b.getMonth(), b.getDate());
  if (next < start) next = new Date(from.getFullYear() + 1, b.getMonth(), b.getDate());
  return Math.round((next.getTime() - start.getTime()) / 86400000);
}

export function daysUntil(date: string, from = new Date()): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.round((parseDate(date).getTime() - start.getTime()) / 86400000);
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h < 6) return 'İyi geceler';
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

export const roleLabel = { member: 'Üye', president: 'Grup Başkanı', admin: 'Yönetici' } as const;
export const statusLabel = { pending: 'Başvuru bekliyor', active: 'Aktif', passive: 'Pasif' } as const;

/** Buluşma saati: "08:59 ile 12:00 arası" */
export const timeRange = (e: { startTime?: string; endTime?: string }) =>
  e.startTime ? (e.endTime ? `${e.startTime} ile ${e.endTime} arası` : e.startTime) : 'Saat duyuruda açıklanacak';
