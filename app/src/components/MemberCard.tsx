import { Contact, Globe, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Member } from '@/api/types';
import { phoneDigits, roleLabel } from '@/lib/format';
import { downloadVcard } from '@/lib/vcard';
import { Avatar } from './ui';

/** Dijital kartvizit: ad, kategori, telefon, e-posta (yönetim notundaki "kart") */
export function BusinessCard({ member, groupName }: { member: Member; groupName?: string }) {
  return (
    <div className="relative overflow-hidden border border-border bg-card">
      <div className="relative h-20 overflow-hidden bg-secondary lg:h-24">
        <svg className="absolute inset-0 h-full w-full opacity-50" viewBox="0 0 400 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g stroke="hsl(0 65% 51%)" strokeWidth="1" strokeDasharray="5 7">
            <line x1="20" y1="20" x2="140" y2="70" />
            <line x1="140" y1="70" x2="260" y2="25" />
            <line x1="260" y1="25" x2="380" y2="80" />
          </g>
          <g fill="hsl(0 65% 51%)">
            <circle cx="20" cy="20" r="3" />
            <circle cx="140" cy="70" r="4" />
            <circle cx="260" cy="25" r="3" />
            <circle cx="380" cy="80" r="4" />
          </g>
        </svg>
        <img src={import.meta.env.BASE_URL + 'pomegranate.webp'} alt="" className="absolute right-4 top-3 h-12 w-auto opacity-90 lg:h-16" />
        {groupName && <p className="absolute left-4 top-3 text-[11px] font-semibold uppercase tracking-widest text-white/70">GBN · {groupName}</p>}
      </div>
      <div className="px-5 pb-5">
        <div className="relative -mt-9 flex items-end gap-4">
          <Avatar member={member} size={76} className="border-4 border-card" />
          <div className="min-w-0 pb-1">
            {member.role !== 'member' && <p className="text-xs font-semibold uppercase tracking-wider text-primary">{roleLabel[member.role]}</p>}
          </div>
        </div>
        <h1 className="mt-3 font-heading text-2xl font-bold leading-tight tracking-tight">{member.name}</h1>
        <p className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-primary">
          <span className="h-1.5 w-1.5 bg-primary" /> {member.category}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {member.title ? `${member.title}, ` : ''}
          {member.company}
        </p>

        <ul className="mt-4 space-y-2 text-sm">
          <li>
            <a href={`tel:+${phoneDigits(member.phone)}`} className="flex items-center gap-3 hover:text-primary">
              <Phone size={16} className="shrink-0 text-primary" /> {member.phone}
            </a>
          </li>
          <li>
            <a href={`mailto:${member.email}`} className="flex items-center gap-3 break-all hover:text-primary">
              <Mail size={16} className="shrink-0 text-primary" /> {member.email}
            </a>
          </li>
          {member.website && (
            <li>
              <a href={member.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 break-all hover:text-primary">
                <Globe size={16} className="shrink-0 text-primary" /> {member.website.replace(/^https?:\/\//, '')}
              </a>
            </li>
          )}
          {member.address && (
            <li className="flex items-center gap-3 text-muted-foreground">
              <MapPin size={16} className="shrink-0 text-primary" /> {member.address}
            </li>
          )}
        </ul>

        <div className="mt-5 grid grid-cols-4 gap-2">
          <ContactBtn href={`tel:+${phoneDigits(member.phone)}`} label="Ara" icon={<Phone size={18} />} />
          <ContactBtn href={`https://wa.me/${phoneDigits(member.phone)}`} label="WhatsApp" icon={<MessageCircle size={18} />} external />
          <ContactBtn href={`mailto:${member.email}`} label="E-posta" icon={<Mail size={18} />} />
          <button
            onClick={() => downloadVcard(member)}
            className="flex flex-col items-center gap-1 border border-border py-2.5 text-xs font-semibold transition-colors hover:border-primary hover:text-primary"
          >
            <Contact size={18} className="text-primary" /> Rehbere
          </button>
        </div>
      </div>
    </div>
  );
}

function ContactBtn({ href, label, icon, external }: { href: string; label: string; icon: React.ReactNode; external?: boolean }) {
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="flex flex-col items-center gap-1 border border-border py-2.5 text-xs font-semibold transition-colors hover:border-primary hover:text-primary"
    >
      <span className="text-primary">{icon}</span>
      {label}
    </a>
  );
}
