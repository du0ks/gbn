import type { Member } from '@/api/types';

const esc = (s = '') => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (m) => '\\' + m);

export function vcard(m: Member): string {
  const [first, ...rest] = m.name.split(' ');
  const last = rest.join(' ');
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${esc(last)};${esc(first)};;;`,
    `FN:${esc(m.name)}`,
    `ORG:${esc(m.company)}`,
    m.title ? `TITLE:${esc(m.title)}` : '',
    `TEL;TYPE=CELL:${m.phone}`,
    `EMAIL;TYPE=INTERNET:${m.email}`,
    m.website ? `URL:${m.website}` : '',
    m.address ? `ADR;TYPE=WORK:;;${esc(m.address)};;;;` : '',
    `NOTE:${esc(`GBN üyesi · ${m.category}`)}`,
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n');
}

export function downloadVcard(m: Member) {
  const blob = new Blob([vcard(m)], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${m.name.replace(/\s+/g, '_')}.vcf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
