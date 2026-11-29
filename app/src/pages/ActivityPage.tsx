import { ArrowDownLeft, ArrowUpRight, Check, Footprints, Handshake, Landmark, Plus, UserPlus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Referral } from '@/api/types';
import { useAction, useApp, useIsDesktop } from '@/lib/store';
import { daysUntil, formatDate, formatShort, tl } from '@/lib/format';
import { Avatar, Badge, Button, Card, Empty, PageHeader, Segmented } from '@/components/ui';
import { ReferralSheet } from '@/components/widgets';
import { VisitBadge } from './MembersPage';

type Tab = 'ziyaret' | 'yonlendirme' | 'misafir' | 'stratejik';

export default function ActivityPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('sekme') as Tab) || 'ziyaret';
  const setTab = (t: Tab) => setParams({ sekme: t }, { replace: true });

  return (
    <div>
      <PageHeader
        kicker="Kayıtlarım"
        title="Aktivitem"
        subtitle="Ziyaretlerin, iş yönlendirmelerin, misafirlerin ve stratejik ziyaretlerin."
        actions={
          <Link to={`/kaydet/${tab}`} className="hidden items-center gap-2 bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent lg:inline-flex">
            <Plus size={16} /> Yeni kayıt
          </Link>
        }
      />
      <Segmented
        className="-mx-4 mb-5 px-2 lg:mx-0 lg:px-0"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'ziyaret', label: <span className="inline-flex items-center gap-1.5"><Footprints size={15} /> Ziyaretler</span> },
          { value: 'yonlendirme', label: <span className="inline-flex items-center gap-1.5"><Handshake size={15} /> Yönlendirmeler</span> },
          { value: 'misafir', label: <span className="inline-flex items-center gap-1.5"><UserPlus size={15} /> Misafirler</span> },
          { value: 'stratejik', label: <span className="inline-flex items-center gap-1.5"><Landmark size={15} /> Stratejik</span> },
        ]}
      />
      {tab === 'ziyaret' && <Visits />}
      {tab === 'yonlendirme' && <Referrals />}
      {tab === 'misafir' && <Guests />}
      {tab === 'stratejik' && <Strategic />}
    </div>
  );
}

function Direction({ out }: { out: boolean }) {
  return out ? (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><ArrowUpRight size={14} /> Giden</span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-success"><ArrowDownLeft size={14} /> Gelen</span>
  );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </Card>
  );
}

function Visits() {
  const { user, data, memberById, api } = useApp();
  const { run, busy } = useAction();
  const desktop = useIsDesktop();
  if (!user) return null;
  const list = data.visits.filter((v) => v.visitor === user.id || v.host === user.id).sort((a, b) => b.date.localeCompare(a.date) || b.created.localeCompare(a.created));
  if (!list.length) return <Empty icon={<Footprints size={28} />} title="Henüz ziyaret yok" text="Bir üyeyi ziyaret ettiğinde buradan bildir." action={<Link to="/kaydet/ziyaret"><Button>Ziyaret bildir</Button></Link>} />;

  const actions = (v: (typeof list)[number]) =>
    v.host === user.id && v.status === 'pending' ? (
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => api.decideVisit(v.id, 'rejected'), 'Reddedildi.')}>Gelmedi</Button>
        <Button size="sm" disabled={busy} onClick={() => run(() => api.decideVisit(v.id, 'confirmed'), 'Onaylandı!')}><Check size={14} /> Onayla</Button>
      </div>
    ) : (
      <VisitBadge status={v.status} />
    );

  if (desktop)
    return (
      <Table head={['Tarih', 'Yön', 'Üye', 'Not', 'Durum']}>
        {list.map((v) => {
          const out = v.visitor === user.id;
          const other = memberById(out ? v.host : v.visitor);
          return (
            <tr key={v.id} className="hover:bg-muted/30">
              <td className="whitespace-nowrap px-4 py-3 tabular">{formatDate(v.date)}</td>
              <td className="px-4 py-3"><Direction out={out} /></td>
              <td className="px-4 py-3">{other && <Link to={`/uyeler/${other.id}`} className="flex items-center gap-2 font-semibold hover:text-primary"><Avatar member={other} size={28} />{other.name}</Link>}</td>
              <td className="max-w-xs truncate px-4 py-3 text-muted-foreground">{v.note}</td>
              <td className="px-4 py-3">{actions(v)}</td>
            </tr>
          );
        })}
      </Table>
    );

  return (
    <ul className="space-y-2">
      {list.map((v) => {
        const out = v.visitor === user.id;
        const other = memberById(out ? v.host : v.visitor);
        return (
          <li key={v.id}>
            <Card className="p-3.5">
              <div className="flex items-center gap-3">
                {other && <Avatar member={other} size={40} />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{other?.name}</p>
                  <p className="text-xs text-muted-foreground">{formatShort(v.date)} · <Direction out={out} /></p>
                </div>
                {!(v.host === user.id && v.status === 'pending') && <VisitBadge status={v.status} />}
              </div>
              {v.host === user.id && v.status === 'pending' && <div className="mt-3 [&>div]:grid [&>div]:grid-cols-2">{actions(v)}</div>}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

const refStatus: Record<Referral['status'], { label: string; tone: 'warning' | 'primary' | 'success' | 'muted' }> = {
  sent: { label: 'Teyit bekliyor', tone: 'warning' },
  accepted: { label: 'Teyit edildi', tone: 'primary' },
  won: { label: 'İşe dönüştü', tone: 'success' },
  lost: { label: 'Olumsuz', tone: 'muted' },
};

function Referrals() {
  const { user, data, memberById } = useApp();
  const desktop = useIsDesktop();
  const [open, setOpen] = useState<Referral | null>(null);
  if (!user) return null;
  const list = data.referrals.filter((r) => r.from === user.id || r.to === user.id).sort((a, b) => b.date.localeCompare(a.date));
  const given = list.filter((r) => r.from === user.id && r.status === 'won').reduce((s, r) => s + (r.closedAmount ?? 0), 0);
  const received = list.filter((r) => r.to === user.id && r.status === 'won').reduce((s, r) => s + (r.closedAmount ?? 0), 0);
  if (!list.length) return <Empty icon={<Handshake size={28} />} title="Henüz yönlendirme yok" action={<Link to="/kaydet/yonlendirme"><Button>İş yönlendir</Button></Link>} />;

  const summary = (
    <div className="mb-4 grid grid-cols-2 gap-3 lg:max-w-xl">
      <Card className="p-4"><p className="text-xs text-muted-foreground">Yönlendirdiğin, kapanan iş</p><p className="mt-1 font-heading text-xl font-bold tabular text-primary">{tl(given)}</p></Card>
      <Card className="p-4"><p className="text-xs text-muted-foreground">Sana gelen, kapanan iş</p><p className="mt-1 font-heading text-xl font-bold tabular text-success">{tl(received)}</p></Card>
    </div>
  );

  return (
    <>
      {summary}
      {desktop ? (
        <Table head={['Tarih', 'Yön', 'Üye', 'Müşteri / iş', 'Tutar', 'Durum']}>
          {list.map((r) => {
            const out = r.from === user.id;
            const other = memberById(out ? r.to : r.from);
            return (
              <tr key={r.id} onClick={() => setOpen(r)} className="cursor-pointer hover:bg-muted/30">
                <td className="whitespace-nowrap px-4 py-3 tabular">{formatDate(r.date)}</td>
                <td className="px-4 py-3"><Direction out={out} /></td>
                <td className="px-4 py-3 font-semibold">{other?.name}</td>
                <td className="max-w-[14rem] truncate px-4 py-3">{r.clientName}</td>
                <td className="whitespace-nowrap px-4 py-3 tabular">{r.closedAmount ? <strong className="text-success">{tl(r.closedAmount)}</strong> : r.estimatedAmount ? <span className="text-muted-foreground">~{tl(r.estimatedAmount)}</span> : '—'}</td>
                <td className="px-4 py-3"><Badge tone={refStatus[r.status].tone}>{refStatus[r.status].label}</Badge>{!out && r.status !== 'won' && r.status !== 'lost' && <span className="ml-2 text-xs font-semibold text-primary">Güncelle →</span>}</td>
              </tr>
            );
          })}
        </Table>
      ) : (
        <ul className="space-y-2">
          {list.map((r) => {
            const out = r.from === user.id;
            const other = memberById(out ? r.to : r.from);
            return (
              <li key={r.id}>
                <button onClick={() => setOpen(r)} className="block w-full text-left">
                  <Card className="p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{r.clientName}</p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{out ? '→' : '←'} {other?.name} · {formatShort(r.date)}</p>
                      </div>
                      <Badge tone={refStatus[r.status].tone}>{refStatus[r.status].label}</Badge>
                    </div>
                    {(r.closedAmount || r.estimatedAmount) && (
                      <p className="mt-2 text-sm tabular">{r.closedAmount ? <strong className="text-success">{tl(r.closedAmount)}</strong> : <span className="text-muted-foreground">Tahmini {tl(r.estimatedAmount!)}</span>}</p>
                    )}
                  </Card>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <ReferralSheet referral={open} onClose={() => setOpen(null)} />
    </>
  );
}

function Guests() {
  const { user, data, api } = useApp();
  const { run, busy } = useAction();
  if (!user) return null;
  const list = data.guests.filter((g) => g.inviter === user.id).sort((a, b) => b.eventDate.localeCompare(a.eventDate));
  if (!list.length) return <Empty icon={<UserPlus size={28} />} title="Henüz misafir davet etmedin" action={<Link to="/kaydet/misafir"><Button>Misafir davet et</Button></Link>} />;
  return (
    <ul className="grid gap-2 lg:grid-cols-2 lg:gap-4">
      {list.map((g) => {
        const past = daysUntil(g.eventDate) < 0;
        return (
          <li key={g.id}>
            <Card className="flex items-center gap-3 p-4">
              <Avatar member={{ name: g.name }} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{g.name}</p>
                <p className="truncate text-xs text-muted-foreground">{[g.category, g.company].filter(Boolean).join(' · ')}</p>
                <p className="text-xs text-muted-foreground">Toplantı: {formatDate(g.eventDate)}</p>
              </div>
              {g.attended ? (
                <Badge tone="success"><Check size={12} /> Katıldı</Badge>
              ) : past ? (
                <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => api.setGuestAttended(g.id, true), 'Katılım işaretlendi.')}>Katıldı</Button>
              ) : (
                <Badge tone="warning">Bekleniyor</Badge>
              )}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

function Strategic() {
  const { user, data, memberById, api, isManager } = useApp();
  const { run, busy } = useAction();
  if (!user) return null;
  const list = data.strategic.filter((s) => s.organizer === user.id || s.participants.includes(user.id) || isManager).sort((a, b) => b.date.localeCompare(a.date));
  if (!list.length) return <Empty icon={<Landmark size={28} />} title="Stratejik ziyaret yok" text="Yılda bir stratejik ziyaret organize etmek üyelik hedeflerindendir." action={<Link to="/kaydet/stratejik"><Button>Organize et</Button></Link>} />;
  return (
    <ul className="grid gap-3 lg:grid-cols-2 lg:gap-4">
      {list.map((s) => {
        const org = memberById(s.organizer);
        const canEdit = s.organizer === user.id || isManager;
        return (
          <li key={s.id}>
            <Card accent={s.status === 'planned'} className="p-4 lg:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-heading font-bold leading-snug">{s.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{s.place} · {formatDate(s.date)}</p>
                </div>
                <Badge tone={s.status === 'done' ? 'success' : s.status === 'planned' ? 'warning' : 'muted'}>
                  {s.status === 'done' ? 'Tamamlandı' : s.status === 'planned' ? 'Planlandı' : 'İptal'}
                </Badge>
              </div>
              {s.description && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.description}</p>}
              <p className="mt-3 text-xs text-muted-foreground">
                Organizatör: <strong className="text-foreground">{org?.name}</strong> · {s.participants.length} katılımcı
              </p>
              <div className="mt-2 flex -space-x-1.5">
                {s.participants.slice(0, 8).map((p) => {
                  const m = memberById(p);
                  return m ? <Avatar key={p} member={m} size={26} className="border-2 border-card" /> : null;
                })}
              </div>
              {canEdit && s.status === 'planned' && (
                <div className="mt-4 flex gap-2">
                  <Button size="sm" disabled={busy} onClick={() => run(() => api.setStrategicStatus(s.id, 'done'), 'Tamamlandı olarak işaretlendi.')}><Check size={14} /> Gerçekleşti</Button>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => api.setStrategicStatus(s.id, 'cancelled'), 'İptal edildi.')}>İptal et</Button>
                </div>
              )}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
