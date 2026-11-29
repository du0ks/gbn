import { ArrowRight, Footprints, Handshake, Sparkles, TrendingUp, UserPlus, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { useApp, useIsDesktop } from '@/lib/store';
import { currentMonth, groupTotals, leaderboard, memberKpi } from '@/lib/kpi';
import { firstName, greeting, monthName, tlCompact } from '@/lib/format';
import { ActivityFeed, Birthdays, MiniLeaderboard, NextEvent, PendingInbox, TargetRings } from '@/components/widgets';
import { Card, Kicker, SectionTitle } from '@/components/ui';
import { quickActions } from '@/components/AppShell';
import { targets } from '@/config/rules';

export default function DashboardPage() {
  const { user, data } = useApp();
  const desktop = useIsDesktop();
  if (!user) return null;
  const now = new Date();
  const period = currentMonth(now);
  const kpi = memberKpi(data, user.id, period);
  const board = leaderboard(data, period);
  const rank = board.findIndex((r) => r.member.id === user.id) + 1;
  const totals = groupTotals(data, period);
  const monthLabel = `${monthName(now.getMonth() + 1)} ${now.getFullYear()}`;
  const missingVisits = Math.max(0, targets.visitsPerMonth - kpi.visitsMade);
  const missingRefs = Math.max(0, targets.referralsPerMonth - kpi.referralsGiven);

  const hint =
    missingVisits + missingRefs === 0
      ? 'Bu ayın hedeflerini tamamladın. Harika gidiyorsun!'
      : `Bu ay hedefe ${[missingVisits && `${missingVisits} ziyaret`, missingRefs && `${missingRefs} yönlendirme`].filter(Boolean).join(' ve ')} kaldı.`;

  return (
    <>
      {/* ================= MOBİL ================= */}
      {!desktop && (
      <div className="space-y-6">
        <div>
          <p className="text-sm text-muted-foreground">{greeting(now)},</p>
          <h1 className="font-heading text-2xl font-bold tracking-tight">{firstName(user.name)} 👋</h1>
        </div>

        <Card accent className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <Kicker>{monthLabel}</Kicker>
            <Link to="/siralama" className="text-right">
              <span className="font-heading text-xl font-extrabold text-primary tabular">{kpi.points}</span>
              <span className="ml-1 text-xs text-muted-foreground">puan · {rank}. sıra</span>
            </Link>
          </div>
          <TargetRings member={user} compact />
          <p className="mt-4 border-t border-border pt-3 text-center text-sm text-muted-foreground">{hint}</p>
        </Card>

        <PendingInbox limit={2} />

        <div className="grid grid-cols-2 gap-3">
          <MiniStat icon={<UserPlus size={16} />} label="Misafir (ay)" value={String(kpi.guestsInvited)} />
          <MiniStat icon={<Wallet size={16} />} label="Yönlendirdiğin iş" value={tlCompact(kpi.referralAmountGiven)} />
        </div>

        <NextEvent />
        <Birthdays />

        <section>
          <SectionTitle className="mb-3" action={<Link to="/aktivite" className="text-sm font-semibold text-primary">Tümü</Link>}>
            Grupta son hareketler
          </SectionTitle>
          <Card className="p-4">
            <ActivityFeed limit={6} />
          </Card>
        </section>
      </div>

      )}

      {/* ================= MASAÜSTÜ ================= */}
      {desktop && (
      <div>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <Kicker className="mb-2">{monthLabel}</Kicker>
            <h1 className="font-heading text-4xl font-bold tracking-tight">
              {greeting(now)}, <span className="text-primary">{firstName(user.name)}.</span>
            </h1>
            <p className="mt-2 text-muted-foreground">{hint}</p>
          </div>
          <div className="flex gap-2">
            {quickActions.slice(0, 2).map(({ to, label, Icon }) => (
              <Link key={to} to={to} className="inline-flex items-center gap-2 whitespace-nowrap border-2 border-foreground/15 bg-card px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:text-primary">
                <Icon size={16} /> {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Sol kolon */}
          <div className="space-y-6 xl:col-span-8">
            <div className="grid grid-cols-[1.25fr_1fr] gap-6">
              <Card accent className="p-6">
                <SectionTitle className="mb-5">Bu ayki hedeflerim</SectionTitle>
                <TargetRings member={user} />
              </Card>
              <div className="relative flex flex-col justify-between overflow-hidden bg-primary p-6 text-primary-foreground">
                <p className="text-xs font-bold uppercase tracking-widest text-primary-foreground/80">Puanım · {monthLabel}</p>
                <div>
                  <p className="font-heading text-6xl font-extrabold leading-none tabular">{kpi.points}</p>
                  <p className="mt-2 text-primary-foreground/85">
                    Grupta <strong>{rank}.</strong> sıradasın ({board.length} üye)
                  </p>
                </div>
                <Link to="/siralama" className="group mt-4 inline-flex items-center gap-2 self-start bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-foreground hover:text-white">
                  Sıralamayı gör <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
                <svg className="pointer-events-none absolute -bottom-6 -right-6 h-40 w-40 opacity-20" viewBox="0 0 160 160" fill="none" aria-hidden="true">
                  <g stroke="white" strokeWidth="2">
                    <line x1="20" y1="30" x2="80" y2="80" />
                    <line x1="80" y1="80" x2="60" y2="140" />
                    <line x1="80" y1="80" x2="140" y2="60" />
                  </g>
                  <g fill="white">
                    <circle cx="20" cy="30" r="5" />
                    <circle cx="80" cy="80" r="7" />
                    <circle cx="60" cy="140" r="5" />
                    <circle cx="140" cy="60" r="6" />
                  </g>
                </svg>
              </div>
            </div>

            <PendingInbox />

            <Card className="p-6">
              <SectionTitle className="mb-5">Grubun bu ayki performansı</SectionTitle>
              <div className="grid grid-cols-4 divide-x divide-border">
                <BigStat icon={<Footprints size={18} />} label="Onaylı ziyaret" value={String(totals.visits)} />
                <BigStat icon={<Handshake size={18} />} label="İş yönlendirmesi" value={String(totals.referrals)} />
                <BigStat icon={<TrendingUp size={18} />} label="Kapanan iş tutarı" value={tlCompact(totals.amount)} />
                <BigStat icon={<UserPlus size={18} />} label="Misafir" value={String(totals.guests)} />
              </div>
            </Card>

            <Card className="p-6">
              <SectionTitle className="mb-5" action={<Link to="/aktivite" className="text-sm font-semibold text-primary hover:underline">Aktivitem →</Link>}>
                Grupta son hareketler
              </SectionTitle>
              <ActivityFeed limit={10} />
            </Card>
          </div>

          {/* Sağ kolon */}
          <div className="grid grid-cols-2 gap-6 xl:col-span-4 xl:grid-cols-1 xl:content-start">
            <NextEvent vertical />
            <Card className="p-5">
              <SectionTitle className="mb-2" action={<Sparkles size={16} className="text-primary" />}>
                Ayın liderleri
              </SectionTitle>
              <MiniLeaderboard period={period} />
            </Card>
            <Birthdays />
            <Card className="p-5">
              <SectionTitle className="mb-3">Kişisel özet</SectionTitle>
              <dl className="space-y-2.5 text-sm">
                <SumRow k="Ağırladığın ziyaret" v={kpi.visitsHosted} />
                <SumRow k="Aldığın yönlendirme" v={kpi.referralsReceived} />
                <SumRow k="Teyit bekleyen yönlendirmen" v={kpi.referralsPending} />
                <SumRow k="Davet ettiğin misafir" v={kpi.guestsInvited} />
                <SumRow k="Yönlendirdiğin iş tutarı" v={tlCompact(kpi.referralAmountGiven)} />
              </dl>
            </Card>
          </div>
        </div>
      </div>
      )}
    </>
  );
}

function MiniStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <span className="text-primary">{icon}</span> {label}
      </p>
      <p className="mt-1.5 font-heading text-xl font-bold tabular">{value}</p>
    </Card>
  );
}

function BigStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="px-5 first:pl-0 last:pr-0">
      <span className="text-primary">{icon}</span>
      <p className="mt-2 font-heading text-3xl font-extrabold tracking-tight tabular">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function SumRow({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="font-semibold tabular">{v}</dd>
    </div>
  );
}
