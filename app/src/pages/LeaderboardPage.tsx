import { Crown, Medal } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useApp, useIsDesktop } from '@/lib/store';
import { currentMonth, leaderboard, type Period } from '@/lib/kpi';
import { monthName, tlCompact } from '@/lib/format';
import { Avatar, Card, PageHeader, Segmented } from '@/components/ui';
import { points, targets } from '@/config/rules';

export default function LeaderboardPage() {
  const { data, user } = useApp();
  const desktop = useIsDesktop();
  const now = new Date();
  const [scope, setScope] = useState<'month' | 'year'>('month');
  const period: Period = scope === 'month' ? currentMonth(now) : { kind: 'year', year: now.getFullYear() };
  const rows = leaderboard(data, period);
  const podium = rows.slice(0, 3);
  const label = scope === 'month' ? `${monthName(now.getMonth() + 1)} ${now.getFullYear()}` : `${now.getFullYear()} yılı`;

  return (
    <div>
      <PageHeader kicker="Puan tablosu" title="Sıralama" subtitle={`${label} · onaylanan ziyaret, teyitli yönlendirme, misafir ve stratejik ziyaretlerden toplanan puanlar.`} />
      <Segmented
        className="-mx-4 mb-6 px-2 lg:mx-0 lg:max-w-xs lg:px-0"
        value={scope}
        onChange={setScope}
        options={[
          { value: 'month', label: 'Bu ay' },
          { value: 'year', label: 'Bu yıl' },
        ]}
      />

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-8">
        <div>
          {/* Kürsü */}
          <div className="mb-6 grid grid-cols-3 items-end gap-2 lg:gap-4">
            {[podium[1], podium[0], podium[2]].map((r, i) => {
              if (!r) return <div key={i} />;
              const place = i === 1 ? 1 : i === 0 ? 2 : 3;
              const h = place === 1 ? 'h-28 lg:h-36' : place === 2 ? 'h-20 lg:h-28' : 'h-14 lg:h-20';
              return (
                <Link key={r.member.id} to={`/uyeler/${r.member.id}`} className="flex flex-col items-center text-center">
                  {place === 1 && <Crown size={22} className="mb-1 text-primary" />}
                  <Avatar member={r.member} size={place === 1 ? (desktop ? 72 : 58) : desktop ? 58 : 48} />
                  <p className="mt-2 line-clamp-1 text-xs font-semibold lg:text-sm">{r.member.name}</p>
                  <p className="text-[11px] text-muted-foreground lg:text-xs">{r.member.category}</p>
                  <div className={`mt-2 flex w-full flex-col items-center justify-start pt-2 ${h} ${place === 1 ? 'bg-primary text-white' : 'bg-secondary text-white'}`}>
                    <span className="font-heading text-2xl font-extrabold lg:text-3xl">{place}</span>
                    <span className="text-xs opacity-80 tabular">{r.kpi.points} puan</span>
                  </div>
                </Link>
              );
            })}
          </div>

          {desktop ? (
            <Card className="overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="w-12 px-4 py-3">#</th>
                    <th className="px-4 py-3">Üye</th>
                    <th className="px-4 py-3 text-right">Ziyaret</th>
                    <th className="px-4 py-3 text-right">Ağırlama</th>
                    <th className="px-4 py-3 text-right">Yönlendirme</th>
                    <th className="px-4 py-3 text-right">Misafir</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">İş tutarı</th>
                    <th className="px-4 py-3 text-right">Puan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map(({ member, kpi }, i) => (
                    <tr key={member.id} className={member.id === user?.id ? 'bg-primary/5' : 'hover:bg-muted/30'}>
                      <td className={`px-4 py-2.5 font-heading font-extrabold ${i < 3 ? 'text-primary' : 'text-muted-foreground'}`}>{i + 1}</td>
                      <td className="px-4 py-2.5">
                        <Link to={`/uyeler/${member.id}`} className="flex items-center gap-3 hover:text-primary">
                          <Avatar member={member} size={30} />
                          <span>
                            <span className="block font-semibold">{member.name}</span>
                            <span className="block text-xs text-muted-foreground">{member.category}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular">{kpi.visitsMade}</td>
                      <td className="px-4 py-2.5 text-right tabular">{kpi.visitsHosted}</td>
                      <td className="px-4 py-2.5 text-right tabular">{kpi.referralsGiven}</td>
                      <td className="px-4 py-2.5 text-right tabular">{kpi.guestsInvited}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right tabular">{kpi.referralAmountGiven ? tlCompact(kpi.referralAmountGiven) : '—'}</td>
                      <td className="px-4 py-2.5 text-right font-heading font-bold tabular">{kpi.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ) : (
            <ol className="divide-y divide-border border border-border bg-card">
              {rows.slice(3).map(({ member, kpi }, i) => (
                <li key={member.id} className={member.id === user?.id ? 'bg-primary/5' : ''}>
                  <Link to={`/uyeler/${member.id}`} className="flex items-center gap-3 px-3 py-2.5">
                    <span className="w-6 text-center font-heading text-sm font-extrabold text-muted-foreground">{i + 4}</span>
                    <Avatar member={member} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{member.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {kpi.visitsMade} ziyaret · {kpi.referralsGiven} yönlendirme
                      </span>
                    </span>
                    <span className="font-heading font-bold tabular">{kpi.points}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </div>

        <aside className="mt-6 lg:mt-0">
          <Card className="p-5">
            <p className="flex items-center gap-2 font-heading font-bold">
              <Medal size={18} className="text-primary" /> Puanlar nasıl kazanılır?
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <PointRow k="Onaylanan ziyaret (iki tarafa)" v={points.visitConfirmed} />
              <PointRow k="Teyitli iş yönlendirmesi" v={points.referralAccepted} />
              <PointRow k="İşe dönüşen yönlendirme" v={points.referralWon} />
              <PointRow k="Misafir daveti" v={points.guestInvited} />
              <PointRow k="Toplantıya katılan misafir" v={points.guestAttended} />
              <PointRow k="Stratejik ziyaret organizasyonu" v={points.strategicDone} />
              <PointRow k="Stratejik ziyarete katılım" v={points.strategicParticipant} />
            </ul>
            <p className="mt-4 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
              Üyelik hedefleri: ayda {targets.visitsPerMonth} ziyaret, ayda {targets.referralsPerMonth} iş yönlendirmesi, yılda {targets.strategicPerYear} stratejik ziyaret.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function PointRow({ k, v }: { k: string; v: number }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-heading font-bold text-primary">+{v}</span>
    </li>
  );
}
