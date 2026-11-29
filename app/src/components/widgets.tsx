import { Cake, Check, ChevronRight, Footprints, Gift, Handshake, Landmark, MapPin, MessageCircle, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import type { Member, Referral } from '@/api/types';
import { useAction, useApp } from '@/lib/store';
import { currentMonth, leaderboard, memberKpi, type Period } from '@/lib/kpi';
import { daysUntil, daysUntilBirthday, firstName, formatDate, formatShort, parseDate, phoneDigits, tl, monthName } from '@/lib/format';
import { targets } from '@/config/rules';
import { Avatar, Button, Card, Empty, Field, MemberLink, Ring, SectionTitle, Sheet } from './ui';

/** Ev sahibi olarak onay bekleyen ziyaretler + teyit bekleyen gelen yönlendirmeler */
export function PendingInbox({ limit = 99 }: { limit?: number } = {}) {
  const { api, user, data, memberById } = useApp();
  const { run, busy } = useAction();
  const [refFor, setRefFor] = useState<Referral | null>(null);
  if (!user) return null;
  const visits = data.visits.filter((v) => v.host === user.id && v.status === 'pending');
  const refs = data.referrals.filter((r) => r.to === user.id && r.status === 'sent');
  if (!visits.length && !refs.length) return null;
  const total = visits.length + refs.length;
  const shownVisits = visits.slice(0, limit);
  const shownRefs = refs.slice(0, Math.max(0, limit - shownVisits.length));

  return (
    <section aria-label="Onay bekleyenler">
      <SectionTitle className="mb-3">
        Onayını bekliyor <span className="ml-1 bg-primary px-2 py-0.5 align-middle text-sm text-white">{total}</span>
      </SectionTitle>
      <div className="space-y-3">
        {shownVisits.map((v) => {
          const m = memberById(v.visitor);
          if (!m) return null;
          return (
            <Card key={v.id} accent className="p-4">
              <div className="flex gap-3">
                <Avatar member={m} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug">
                    <MemberLink id={m.id} name={m.name} /> seni ziyarete geldiğini bildirdi.
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    <Footprints size={12} className="mr-1 inline" />
                    {formatDate(v.date, { weekday: true })} · {m.category}
                  </p>
                  {v.note && <p className="mt-2 border-l-2 border-border pl-2.5 text-sm italic text-muted-foreground">“{v.note}”</p>}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" disabled={busy} onClick={() => run(() => api.decideVisit(v.id, 'rejected'), 'Ziyaret reddedildi.')}>
                  <X size={16} /> Gelmedi
                </Button>
                <Button size="sm" disabled={busy} onClick={() => run(() => api.decideVisit(v.id, 'confirmed'), 'Onaylandı! İkinize de puan eklendi.')}>
                  <Check size={16} /> Onayla
                </Button>
              </div>
            </Card>
          );
        })}
        {shownRefs.map((r) => {
          const m = memberById(r.from);
          if (!m) return null;
          return (
            <Card key={r.id} accent className="p-4">
              <div className="flex gap-3">
                <Avatar member={m} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug">
                    <MemberLink id={m.id} name={m.name} /> sana iş yönlendirdi: <strong>{r.clientName}</strong>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    <Handshake size={12} className="mr-1 inline" />
                    {formatDate(r.date)}
                    {r.estimatedAmount ? ` · tahmini ${tl(r.estimatedAmount)}` : ''}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">{r.description}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => setRefFor(r)}>
                  Detay
                </Button>
                <Button size="sm" disabled={busy} onClick={() => run(() => api.updateReferral(r.id, { status: 'accepted' }), 'Yönlendirme teyit edildi.')}>
                  <Check size={16} /> Aldım
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
      {total > shownVisits.length + shownRefs.length && (
        <Link to="/aktivite" className="mt-3 flex items-center justify-center gap-1 border border-dashed border-border py-2.5 text-sm font-semibold text-primary">
          {total - shownVisits.length - shownRefs.length} tane daha <ChevronRight size={16} />
        </Link>
      )}
      <ReferralSheet referral={refFor} onClose={() => setRefFor(null)} />
    </section>
  );

}

/** Gelen yönlendirmenin detay + durum güncelleme penceresi (alan üye için) */
export function ReferralSheet({ referral, onClose }: { referral: Referral | null; onClose: () => void }) {
  const { api, user, memberById } = useApp();
  const { run, busy } = useAction();
  const [amount, setAmount] = useState('');
  if (!referral) return <Sheet open={false} onClose={onClose} title="" children={null} />;
  const from = memberById(referral.from);
  const to = memberById(referral.to);
  const canUpdate = user?.id === referral.to;
  const statusText = { sent: 'Teyit bekliyor', accepted: 'Teyit edildi', won: 'İşe dönüştü', lost: 'Olumsuz' }[referral.status];

  return (
    <Sheet open={!!referral} onClose={onClose} title="İş yönlendirmesi">
      <dl className="space-y-3 text-sm">
        <Row k="Müşteri / iş" v={<strong>{referral.clientName}</strong>} />
        {referral.clientPhone && (
          <Row k="Telefon" v={<a href={`tel:${phoneDigits(referral.clientPhone)}`} className="font-semibold text-primary">{referral.clientPhone}</a>} />
        )}
        <Row k="Açıklama" v={referral.description} />
        <Row k="Yönlendiren" v={from?.name ?? '—'} />
        <Row k="Alan" v={to?.name ?? '—'} />
        <Row k="Tarih" v={formatDate(referral.date)} />
        {referral.estimatedAmount ? <Row k="Tahmini tutar" v={tl(referral.estimatedAmount)} /> : null}
        {referral.closedAmount ? <Row k="Kapanan tutar" v={<strong className="text-success">{tl(referral.closedAmount)}</strong>} /> : null}
        <Row k="Durum" v={statusText} />
      </dl>

      {canUpdate && referral.status !== 'won' && referral.status !== 'lost' && (
        <div className="mt-6 space-y-3 border-t border-border pt-5">
          {referral.status === 'sent' && (
            <Button block disabled={busy} onClick={() => run(() => api.updateReferral(referral.id, { status: 'accepted' }), 'Yönlendirme teyit edildi.').then(onClose)}>
              <Check size={16} /> Aldım, teşekkürler
            </Button>
          )}
          <Field label="İş kapandıysa tutarı gir (TL)" hint="İş yönlendirme tutarları KPI raporuna yansır.">
            <input className="field" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} placeholder="ör. 250000" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" disabled={busy} onClick={() => run(() => api.updateReferral(referral.id, { status: 'lost' }), 'Kaydedildi.').then(onClose)}>
              Olmadı
            </Button>
            <Button
              variant="dark"
              disabled={busy || !amount}
              onClick={() => run(() => api.updateReferral(referral.id, { status: 'won', closedAmount: Number(amount) }), 'Harika! İş kapandı olarak kaydedildi.').then(onClose)}
            >
              İş kapandı
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="min-w-0 break-words">{v}</dd>
    </div>
  );
}

/** Bu ayın hedef halkaları */
export function TargetRings({ member, compact }: { member: Member; compact?: boolean }) {
  const { data } = useApp();
  const now = new Date();
  const m = memberKpi(data, member.id, currentMonth(now));
  const y = memberKpi(data, member.id, { kind: 'year', year: now.getFullYear() });
  const items = [
    { label: 'Ziyaret', sub: 'bu ay', value: m.visitsMade, target: targets.visitsPerMonth },
    { label: 'Yönlendirme', sub: 'bu ay', value: m.referralsGiven, target: targets.referralsPerMonth },
    { label: 'Stratejik', sub: `${now.getFullYear()}`, value: y.strategicOrganized, target: targets.strategicPerYear },
  ];
  return (
    <div className={`grid grid-cols-3 ${compact ? 'gap-2' : 'gap-4'}`}>
      {items.map((it) => (
        <div key={it.label} className="flex flex-col items-center text-center">
          <Ring value={it.value} target={it.target} size={compact ? 72 : 92} stroke={compact ? 6 : 8}>
            <span className={`font-heading font-extrabold leading-none tabular ${compact ? 'text-xl' : 'text-2xl'}`}>
              {it.value}
              <span className="text-sm font-semibold text-muted-foreground">/{it.target}</span>
            </span>
          </Ring>
          <span className="mt-2 text-sm font-semibold">{it.label}</span>
          <span className="text-xs text-muted-foreground">{it.sub}</span>
        </div>
      ))}
    </div>
  );
}

export function Birthdays({ days = 7 }: { days?: number }) {
  const { data, user } = useApp();
  const list = data.members
    .filter((m) => m.status === 'active' && m.birthday)
    .map((m) => ({ m, d: daysUntilBirthday(m.birthday!) }))
    .filter((x) => x.d <= days)
    .sort((a, b) => a.d - b.d);
  return (
    <Card className="p-4 lg:p-5">
      <SectionTitle className="mb-3">
        <span className="inline-flex items-center gap-2">
          <Cake size={18} className="text-primary" /> Doğum günleri
        </span>
      </SectionTitle>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">Önümüzdeki {days} günde doğum günü yok.</p>
      ) : (
        <ul className="space-y-3">
          {list.map(({ m, d }) => {
            const bd = parseDate(m.birthday!);
            const msg = encodeURIComponent(`Merhaba ${firstName(m.name)}, doğum gününüz kutlu olsun! Nice sağlıklı ve bereketli yıllara. 🎉`);
            return (
              <li key={m.id} className="flex items-center gap-3">
                <Avatar member={m} size={36} />
                <div className="min-w-0 flex-1">
                  <Link to={`/uyeler/${m.id}`} className="block truncate text-sm font-semibold hover:text-primary">
                    {m.name}
                    {m.id === user?.id && ' (sen)'}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {d === 0 ? <span className="font-semibold text-primary">Bugün!</span> : d === 1 ? 'Yarın' : `${bd.getDate()} ${monthName(bd.getMonth() + 1)} · ${d} gün sonra`}
                  </p>
                </div>
                {d === 0 && m.id !== user?.id && (
                  <a
                    href={`https://wa.me/${phoneDigits(m.phone)}?text=${msg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 bg-primary px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <Gift size={14} /> Kutla
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** Sitedeki etkinlik bandının uygulama versiyonu */
export function NextEvent({ vertical }: { vertical?: boolean } = {}) {
  const { events } = useApp();
  const next = [...events].filter((e) => daysUntil(e.date.slice(0, 10)) >= 0).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!next) return null;
  const d = parseDate(next.date.slice(0, 10));
  const left = daysUntil(next.date.slice(0, 10));
  return (
    <Link to="/etkinlikler" className="group relative block overflow-hidden bg-secondary text-white">
      <img src={import.meta.env.BASE_URL + 'images/events.webp'} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 transition-transform duration-500 group-hover:scale-105" />
      <div className={`relative flex gap-4 p-5 ${vertical ? 'flex-col' : 'items-center'}`}>
        <div className="flex items-start gap-2">
          <span className="font-heading text-5xl font-extrabold leading-none">{d.getDate()}</span>
          <span className="mt-1 flex flex-col font-heading text-xs font-bold uppercase tracking-wider">
            {monthName(d.getMonth() + 1)}
            <span className="text-primary">{d.getFullYear()}</span>
          </span>
        </div>
        <div className={`min-w-0 flex-1 ${vertical ? 'border-t border-white/20 pt-4' : 'border-l border-white/20 pl-4'}`}>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-primary">
            Yaklaşan etkinlik · {left === 0 ? 'bugün' : `${left} gün`}
          </p>
          <p className="mt-1 font-heading font-bold leading-tight">{next.title}</p>
          <p className="mt-1 flex items-center gap-1 truncate text-xs text-white/70">
            <MapPin size={12} className="text-primary" /> {next.startTime ? `${next.startTime}–${next.endTime ?? ''} · ` : ''}{next.location}
          </p>
        </div>
        <ChevronRight size={20} className={`shrink-0 text-white/60 transition-transform group-hover:translate-x-1 ${vertical ? 'absolute right-5 top-6' : ''}`} />
      </div>
    </Link>
  );
}

type FeedItem = { id: string; date: string; created: string; icon: React.ReactNode; text: React.ReactNode; members: Member[] };

export function useFeed(limit = 12, onlyMember?: string): FeedItem[] {
  const { data, memberById } = useApp();
  const items: FeedItem[] = [];
  const has = (...ids: string[]) => !onlyMember || ids.includes(onlyMember);
  for (const v of data.visits) {
    if (v.status !== 'confirmed' || !has(v.visitor, v.host)) continue;
    const a = memberById(v.visitor), b = memberById(v.host);
    if (!a || !b) continue;
    items.push({ id: v.id, date: v.date, created: v.decidedAt ?? v.created, members: [a, b], icon: <Footprints size={15} />, text: <><MemberLink id={a.id} name={a.name} /> → <MemberLink id={b.id} name={b.name} /> ziyaret etti</> });
  }
  for (const r of data.referrals) {
    if (r.status === 'sent' || !has(r.from, r.to)) continue;
    const a = memberById(r.from), b = memberById(r.to);
    if (!a || !b) continue;
    items.push({
      id: r.id, date: r.date, created: r.created, members: [a, b], icon: <Handshake size={15} />,
      text: <><MemberLink id={a.id} name={a.name} /> → <MemberLink id={b.id} name={b.name} /> iş yönlendirdi{r.status === 'won' && r.closedAmount ? <> · <strong className="text-success">{tl(r.closedAmount)}</strong> kapandı</> : null}</>,
    });
  }
  for (const g of data.guests) {
    if (!has(g.inviter)) continue;
    const a = memberById(g.inviter);
    if (!a) continue;
    items.push({ id: g.id, date: g.created.slice(0, 10), created: g.created, members: [a], icon: <UserPlus size={15} />, text: <><MemberLink id={a.id} name={a.name} /> misafir davet etti: {g.name}</> });
  }
  for (const s of data.strategic) {
    if (!has(s.organizer, ...s.participants)) continue;
    const a = memberById(s.organizer);
    if (!a) continue;
    items.push({ id: s.id, date: s.date, created: s.created, members: [a], icon: <Landmark size={15} />, text: <><MemberLink id={a.id} name={a.name} /> stratejik ziyaret {s.status === 'done' ? 'gerçekleştirdi' : 'planladı'}: {s.title}</> });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date) || b.created.localeCompare(a.created)).slice(0, limit);
}

export function ActivityFeed({ limit = 8, onlyMember }: { limit?: number; onlyMember?: string }) {
  const items = useFeed(limit, onlyMember);
  if (!items.length) return <Empty icon={<MessageCircle size={28} />} title="Henüz aktivite yok" />;
  return (
    <ol className="relative">
      {items.map((it, i) => (
        <li key={it.id} className="relative flex gap-3 pb-4 last:pb-0">
          {i < items.length - 1 && <span className="absolute bottom-0 left-[15px] top-8 border-l border-dashed border-primary/30" aria-hidden="true" />}
          <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-card text-primary">{it.icon}</span>
          <div className="min-w-0 flex-1 pt-1">
            <p className="text-sm leading-snug">{it.text}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{formatShort(it.date)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function MiniLeaderboard({ period = currentMonth(), limit = 5 }: { period?: Period; limit?: number }) {
  const { data, user } = useApp();
  const rows = leaderboard(data, period).slice(0, limit);
  return (
    <ol className="divide-y divide-border">
      {rows.map(({ member, kpi }, i) => (
        <li key={member.id} className={`flex items-center gap-3 py-2.5 ${member.id === user?.id ? 'bg-primary/5' : ''}`}>
          <span className={`w-5 text-center font-heading text-sm font-extrabold ${i < 3 ? 'text-primary' : 'text-muted-foreground'}`}>{i + 1}</span>
          <Avatar member={member} size={32} />
          <Link to={`/uyeler/${member.id}`} className="min-w-0 flex-1 truncate text-sm font-semibold hover:text-primary">
            {member.name}
          </Link>
          <span className="font-heading text-sm font-bold tabular">{kpi.points}</span>
        </li>
      ))}
    </ol>
  );
}

