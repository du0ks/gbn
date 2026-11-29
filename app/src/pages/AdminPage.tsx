import { AlertTriangle, CalendarClock, Check, ChevronLeft, ChevronRight, Download, ShieldCheck, UserCheck, UserX, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Member } from '@/api/types';
import { useAction, useApp, useIsDesktop } from '@/lib/store';
import { groupTotals, memberKpi, monthlyCompliance, type Compliance } from '@/lib/kpi';
import { daysUntil, formatDate, monthName, roleLabel, tl, tlCompact, today } from '@/lib/format';
import { Avatar, Badge, Button, Card, Empty, PageHeader, Segmented } from '@/components/ui';
import { membershipWarningDays, targets } from '@/config/rules';

type Tab = 'kpi' | 'basvuru' | 'uyelik';

export default function AdminPage() {
  const { isManager, data } = useApp();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('sekme') as Tab) || 'kpi';
  if (!isManager) return <Empty icon={<ShieldCheck size={28} />} title="Bu sayfa yöneticilere özeldir" />;
  const pending = data.members.filter((m) => m.status === 'pending').length;
  const expiring = data.members.filter((m) => m.status === 'active' && m.membershipEnd && daysUntil(m.membershipEnd) <= membershipWarningDays[0]).length;

  return (
    <div>
      <PageHeader kicker="Yönetim" title="Grup yönetimi" subtitle="Üye KPI takibi, üyelik başvuruları ve üyelik süreleri." />
      <Segmented
        className="-mx-4 mb-5 px-2 lg:mx-0 lg:px-0"
        value={tab}
        onChange={(t) => setParams({ sekme: t }, { replace: true })}
        options={[
          { value: 'kpi', label: 'KPI raporu' },
          { value: 'basvuru', label: <>Başvurular {pending > 0 && <span className="ml-1 bg-primary px-1.5 text-xs text-white">{pending}</span>}</> },
          { value: 'uyelik', label: <>Üyelikler {expiring > 0 && <span className="ml-1 bg-warning px-1.5 text-xs text-white">{expiring}</span>}</> },
        ]}
      />
      {tab === 'kpi' && <KpiReport />}
      {tab === 'basvuru' && <Applications />}
      {tab === 'uyelik' && <Memberships />}
    </div>
  );
}

const levelBadge: Record<Compliance, { tone: 'success' | 'warning' | 'primary'; label: string }> = {
  good: { tone: 'success', label: 'Hedefte' },
  warn: { tone: 'warning', label: 'Takipte' },
  bad: { tone: 'primary', label: 'Riskli' },
};
const dotColor: Record<Compliance, string> = { good: 'bg-success', warn: 'bg-warning', bad: 'bg-primary' };

function shift(y: number, m: number, d: number) {
  const date = new Date(y, m - 1 + d, 1);
  return { y: date.getFullYear(), m: date.getMonth() + 1 };
}

function KpiReport() {
  const { data } = useApp();
  const desktop = useIsDesktop();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() + 1 });
  const isCurrent = ym.y === now.getFullYear() && ym.m === now.getMonth() + 1;
  const period = { kind: 'month' as const, year: ym.y, month: ym.m };
  const members = data.members.filter((m) => m.status === 'active');
  const rows = members
    .map((m) => {
      const c = monthlyCompliance(data, m.id, ym.y, ym.m);
      const k = memberKpi(data, m.id, period);
      const trend = [-2, -1, 0].map((d) => {
        const s = shift(ym.y, ym.m, d);
        return monthlyCompliance(data, m.id, s.y, s.m).level;
      });
      return { m, c, k, trend };
    })
    .sort((a, b) => a.c.ratio - b.c.ratio || a.m.name.localeCompare(b.m.name, 'tr'));
  const totals = groupTotals(data, period);
  const risky = rows.filter((r) => r.trend.every((t) => t === 'bad'));
  const counts = { good: rows.filter((r) => r.c.level === 'good').length, warn: rows.filter((r) => r.c.level === 'warn').length, bad: rows.filter((r) => r.c.level === 'bad').length };

  const exportCsv = () => {
    const head = ['Üye', 'Kategori', 'Ziyaret', 'Ağırlama', 'Yönlendirme', 'Teyitsiz yönlendirme', 'Misafir', 'Stratejik (yıl)', 'Yönlendirilen iş tutarı (TL)', 'Puan', 'Durum'];
    const lines = rows.map(({ m, c, k }) =>
      [m.name, m.category, k.visitsMade, k.visitsHosted, k.referralsGiven, k.referralsPending, k.guestsInvited, c.strategic.done, k.referralAmountGiven, k.points, levelBadge[c.level].label]
        .map((x) => `"${String(x).replace(/"/g, '""')}"`)
        .join(';'),
    );
    const blob = new Blob(['﻿' + [head.join(';'), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gbn-kpi-${ym.y}-${String(ym.m).padStart(2, '0')}.csv`;
    a.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center border border-border bg-card">
          <button className="p-2.5 hover:bg-muted" onClick={() => setYm(shift(ym.y, ym.m, -1))} aria-label="Önceki ay"><ChevronLeft size={18} /></button>
          <span className="min-w-36 px-2 text-center font-heading text-sm font-bold">{monthName(ym.m)} {ym.y}</span>
          <button className="p-2.5 hover:bg-muted disabled:opacity-30" disabled={isCurrent} onClick={() => setYm(shift(ym.y, ym.m, 1))} aria-label="Sonraki ay"><ChevronRight size={18} /></button>
        </div>
        <Button variant="outline" size="sm" onClick={exportCsv}><Download size={15} /> Excel'e aktar (CSV)</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Onaylı ziyaret" value={String(totals.visits)} />
        <Kpi label="Teyitli yönlendirme" value={String(totals.referrals)} />
        <Kpi label="Kapanan iş tutarı" value={tlCompact(totals.amount)} />
        <Kpi label="Misafir" value={String(totals.guests)} />
        <div className="col-span-2 border border-border bg-card p-4 lg:col-span-1">
          <p className="text-xs text-muted-foreground">Üye uyumu</p>
          <div className="mt-2 flex h-2 overflow-hidden">
            <span className="bg-success" style={{ flex: counts.good }} />
            <span className="bg-warning" style={{ flex: counts.warn }} />
            <span className="bg-primary" style={{ flex: counts.bad }} />
          </div>
          <p className="mt-2 text-xs"><span className="text-success">{counts.good} hedefte</span> · <span className="text-warning">{counts.warn} takipte</span> · <span className="text-primary">{counts.bad} riskli</span></p>
        </div>
      </div>

      {risky.length > 0 && (
        <div className="flex gap-3 border-l-2 border-primary bg-primary/5 p-4 text-sm">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-primary" />
          <p>
            <strong>Üst üste 3 ay hedefin altında kalan üyeler:</strong> {risky.map((r) => r.m.name).join(', ')}. Üyelik durumlarının değerlendirilmesi önerilir.
          </p>
        </div>
      )}

      {desktop ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Üye</th>
                <th className="px-3 py-3 text-center">Ziyaret<br /><span className="normal-case tracking-normal">hedef {targets.visitsPerMonth}</span></th>
                <th className="px-3 py-3 text-center">Yönlendirme<br /><span className="normal-case tracking-normal">hedef {targets.referralsPerMonth}</span></th>
                <th className="px-3 py-3 text-center">Stratejik<br /><span className="normal-case tracking-normal">yıllık {targets.strategicPerYear}</span></th>
                <th className="px-3 py-3 text-center">Misafir</th>
                <th className="px-3 py-3 text-right">İş tutarı</th>
                <th className="px-3 py-3 text-center">Son 3 ay</th>
                <th className="px-4 py-3">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ m, c, k, trend }) => (
                <tr key={m.id} className="hover:bg-muted/30">
                  <td className="px-4 py-2.5">
                    <Link to={`/uyeler/${m.id}`} className="flex items-center gap-3 hover:text-primary">
                      <Avatar member={m} size={30} />
                      <span><span className="block font-semibold">{m.name}</span><span className="block text-xs text-muted-foreground">{m.category}</span></span>
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-center"><Frac done={c.visits.done} target={c.visits.target} /></td>
                  <td className="px-3 py-2.5 text-center"><Frac done={c.referrals.done} target={c.referrals.target} />{k.referralsPending > 0 && <span className="block text-[11px] text-muted-foreground">+{k.referralsPending} teyitsiz</span>}</td>
                  <td className="px-3 py-2.5 text-center"><Frac done={c.strategic.done} target={c.strategic.target} /></td>
                  <td className="px-3 py-2.5 text-center tabular">{k.guestsInvited}</td>
                  <td className="px-3 py-2.5 text-right tabular">{k.referralAmountGiven ? tl(k.referralAmountGiven) : '—'}</td>
                  <td className="px-3 py-2.5"><div className="flex justify-center gap-1">{trend.map((t, i) => <span key={i} className={`h-3 w-3 ${dotColor[t]}`} title={levelBadge[t].label} />)}</div></td>
                  <td className="px-4 py-2.5"><Badge tone={levelBadge[c.level].tone}>{levelBadge[c.level].label}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <ul className="space-y-2">
          {rows.map(({ m, c, k, trend }) => (
            <li key={m.id}>
              <Card className="p-3.5">
                <div className="flex items-center gap-3">
                  <Avatar member={m} size={38} />
                  <Link to={`/uyeler/${m.id}`} className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{m.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{m.category}</p>
                  </Link>
                  <Badge tone={levelBadge[c.level].tone}>{levelBadge[c.level].label}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
                  <div><Frac done={c.visits.done} target={c.visits.target} /><p className="text-muted-foreground">Ziyaret</p></div>
                  <div><Frac done={c.referrals.done} target={c.referrals.target} /><p className="text-muted-foreground">Yönl.</p></div>
                  <div><span className="font-heading text-base font-bold">{k.guestsInvited}</span><p className="text-muted-foreground">Misafir</p></div>
                  <div className="flex flex-col items-center"><div className="mt-1.5 flex gap-1">{trend.map((t, i) => <span key={i} className={`h-2.5 w-2.5 ${dotColor[t]}`} />)}</div><p className="mt-1 text-muted-foreground">3 ay</p></div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-2xl font-bold tabular">{value}</p>
    </div>
  );
}

function Frac({ done, target }: { done: number; target: number }) {
  return (
    <span className={`font-heading text-base font-bold tabular ${done >= target ? 'text-success' : done === 0 ? 'text-primary' : ''}`}>
      {done}<span className="text-xs font-normal text-muted-foreground">/{target}</span>
    </span>
  );
}

const plusYear = (d: string) => {
  const [y, m, dd] = d.split('-').map(Number);
  return `${y! + 1}-${String(m).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
};

function Applications() {
  const { data, api } = useApp();
  const { run, busy } = useAction();
  const list = data.members.filter((m) => m.status === 'pending');
  const taken = new Map(data.members.filter((m) => m.status === 'active').map((m) => [m.category.toLocaleLowerCase('tr'), m]));
  if (!list.length) return <Empty icon={<UserCheck size={28} />} title="Bekleyen başvuru yok" />;
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {list.map((m) => {
        const clash = taken.get(m.category.toLocaleLowerCase('tr'));
        return (
          <li key={m.id}>
            <Card accent className="p-5">
              <div className="flex items-center gap-3">
                <Avatar member={m} size={46} />
                <div className="min-w-0">
                  <p className="font-heading font-bold">{m.name}</p>
                  <p className="text-sm text-primary">{m.category}</p>
                </div>
              </div>
              <dl className="mt-4 space-y-1.5 text-sm">
                <p><span className="text-muted-foreground">Firma:</span> {m.company}</p>
                <p><span className="text-muted-foreground">Telefon:</span> {m.phone}</p>
                <p className="break-all"><span className="text-muted-foreground">E-posta:</span> {m.email}</p>
                {m.referredBy && <p><span className="text-muted-foreground">Referans:</span> {m.referredBy}</p>}
                <p><span className="text-muted-foreground">Başvuru:</span> {formatDate(m.created.slice(0, 10))}</p>
              </dl>
              {clash && (
                <p className="mt-3 flex gap-2 bg-warning/10 p-2.5 text-xs text-warning">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" /> Bu kategoride zaten bir üye var: {clash.name}. Her sektörden bir üye kuralını kontrol edin.
                </p>
              )}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" disabled={busy} onClick={() => run(() => api.adminUpdateMember(m.id, { status: 'passive' }), 'Başvuru reddedildi.')}><X size={15} /> Reddet</Button>
                <Button size="sm" disabled={busy} onClick={() => run(() => api.adminUpdateMember(m.id, { status: 'active', membershipStart: today(), membershipEnd: plusYear(today()) }), `${m.name} üyeliğe kabul edildi.`)}><Check size={15} /> Onayla</Button>
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

function Memberships() {
  const { data, api } = useApp();
  const { run, busy } = useAction();
  const desktop = useIsDesktop();
  const [confirm, setConfirm] = useState<Member | null>(null);
  const list = data.members
    .filter((m) => m.status !== 'pending')
    .sort((a, b) => (a.status === b.status ? (a.membershipEnd ?? '9').localeCompare(b.membershipEnd ?? '9') : a.status === 'active' ? -1 : 1));

  const endCell = (m: Member) => {
    if (!m.membershipEnd) return '—';
    const d = daysUntil(m.membershipEnd);
    return (
      <span className="inline-flex flex-wrap items-center gap-2">
        {formatDate(m.membershipEnd)}
        {m.status === 'active' && d <= membershipWarningDays[0] && <Badge tone={d <= membershipWarningDays[1] ? 'primary' : 'warning'}><CalendarClock size={12} /> {d < 0 ? 'süresi doldu' : `${d} gün`}</Badge>}
      </span>
    );
  };
  const actions = (m: Member) =>
    m.status === 'active' ? (
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => api.adminUpdateMember(m.id, { membershipEnd: plusYear(m.membershipEnd ?? today()) }), 'Üyelik 1 yıl uzatıldı.')}>+1 yıl</Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirm(m)}><UserX size={15} /></Button>
      </div>
    ) : (
      <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => api.adminUpdateMember(m.id, { status: 'active' }), 'Üyelik yeniden aktif.')}>Aktifleştir</Button>
    );

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        Üyelik bitişinden {membershipWarningDays.join(' ve ')} gün önce üyeye ve yöneticilere otomatik bilgilendirme e-postası gönderilir (e-posta sistemi bağlandığında).
      </p>
      {desktop ? (
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr><th className="px-4 py-3">Üye</th><th className="px-4 py-3">Rol</th><th className="px-4 py-3">Başlangıç</th><th className="px-4 py-3">Bitiş</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3"></th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map((m) => (
                <tr key={m.id} className={m.status === 'passive' ? 'opacity-60' : 'hover:bg-muted/30'}>
                  <td className="px-4 py-2.5"><span className="flex items-center gap-3"><Avatar member={m} size={30} /><span><span className="block font-semibold">{m.name}</span><span className="block text-xs text-muted-foreground">{m.category}</span></span></span></td>
                  <td className="px-4 py-2.5">{roleLabel[m.role]}</td>
                  <td className="px-4 py-2.5 tabular">{m.membershipStart ? formatDate(m.membershipStart) : '—'}</td>
                  <td className="px-4 py-2.5 tabular">{endCell(m)}</td>
                  <td className="px-4 py-2.5"><Badge tone={m.status === 'active' ? 'success' : 'muted'}>{m.status === 'active' ? 'Aktif' : 'Pasif'}</Badge></td>
                  <td className="px-4 py-2.5">{actions(m)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <ul className="space-y-2">
          {list.map((m) => (
            <li key={m.id}>
              <Card className={`p-3.5 ${m.status === 'passive' ? 'opacity-60' : ''}`}>
                <div className="flex items-center gap-3">
                  <Avatar member={m} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{m.name}</p>
                    <p className="text-xs text-muted-foreground">Bitiş: {endCell(m)}</p>
                  </div>
                </div>
                <div className="mt-3 flex justify-end">{actions(m)}</div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {confirm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" role="alertdialog" aria-modal="true">
          <Card className="w-full max-w-sm p-6">
            <p className="font-heading text-lg font-bold">Üyelikten çıkarılsın mı?</p>
            <p className="mt-2 text-sm text-muted-foreground">{confirm.name} pasif duruma alınacak ve uygulamaya giriş yapamayacak. Daha sonra yeniden aktifleştirebilirsiniz.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => setConfirm(null)}>Vazgeç</Button>
              <Button disabled={busy} onClick={() => run(() => api.adminUpdateMember(confirm.id, { status: 'passive' }), 'Üye pasife alındı.').then(() => setConfirm(null))}>Çıkar</Button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
