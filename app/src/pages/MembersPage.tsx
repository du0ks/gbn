import { ArrowLeft, Check, ChevronRight, Clock, Footprints, Handshake, MessageCircle, Phone, Search, Users } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { Member } from '@/api/types';
import { useAction, useApp, useIsDesktop } from '@/lib/store';
import { currentMonth, memberKpi } from '@/lib/kpi';
import { formatDate, phoneDigits, today, tlCompact } from '@/lib/format';
import { BusinessCard } from '@/components/MemberCard';
import { Avatar, Badge, Button, Card, Empty, Field, PageHeader, SectionTitle, Sheet } from '@/components/ui';
import { ActivityFeed } from '@/components/widgets';
import { targets } from '@/config/rules';

const norm = (s: string) => s.toLocaleLowerCase('tr');

function useFilteredMembers(q: string, cat: string) {
  const { data } = useApp();
  return useMemo(() => {
    const n = norm(q.trim());
    return data.members
      .filter((m) => m.status === 'active')
      .filter((m) => !cat || m.category === cat)
      .filter((m) => !n || [m.name, m.company, m.category, m.title ?? ''].some((x) => norm(x).includes(n)))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }, [data.members, q, cat]);
}

export default function MembersPage() {
  const { id } = useParams();
  const desktop = useIsDesktop();
  if (!desktop && id) return <MemberDetailMobile id={id} />;
  return desktop ? <MembersDesktop selected={id} /> : <MembersMobile />;
}

function MembersMobile() {
  const { data } = useApp();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const list = useFilteredMembers(q, cat);
  const cats = [...new Set(data.members.filter((m) => m.status === 'active').map((m) => m.category))].sort((a, b) => a.localeCompare(b, 'tr'));

  return (
    <div>
      <PageHeader title="Üyeler" subtitle={`${list.length} üye · her sektörden bir kişi`} />
      <SearchBox q={q} setQ={setQ} />
      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={!cat} onClick={() => setCat('')}>Tümü</Chip>
        {cats.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(cat === c ? '' : c)}>{c}</Chip>
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {list.map((m) => (
          <li key={m.id}>
            <Card className="flex items-center gap-3 p-3">
              <Link to={`/uyeler/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar member={m} size={46} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{m.name}</p>
                  <p className="truncate text-sm font-medium text-primary">{m.category}</p>
                  <p className="truncate text-xs text-muted-foreground">{m.company}</p>
                </div>
              </Link>
              <a href={`tel:+${phoneDigits(m.phone)}`} className="flex h-10 w-10 shrink-0 items-center justify-center border border-border text-primary" aria-label={`${m.name} ara`}>
                <Phone size={18} />
              </a>
              <a href={`https://wa.me/${phoneDigits(m.phone)}`} target="_blank" rel="noopener noreferrer" className="flex h-10 w-10 shrink-0 items-center justify-center border border-border text-primary" aria-label={`${m.name} WhatsApp`}>
                <MessageCircle size={18} />
              </a>
            </Card>
          </li>
        ))}
      </ul>
      {!list.length && <Empty icon={<Users size={28} />} title="Üye bulunamadı" text="Arama veya kategori filtresini değiştirin." />}
    </div>
  );
}

function MembersDesktop({ selected }: { selected?: string }) {
  const { data, user } = useApp();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const list = useFilteredMembers(q, cat);
  const navigate = useNavigate();
  const cats = [...new Set(data.members.filter((m) => m.status === 'active').map((m) => m.category))].sort((a, b) => a.localeCompare(b, 'tr'));
  const sel = selected ?? list[0]?.id;
  const period = currentMonth();

  return (
    <div>
      <PageHeader
        kicker="Üye networkü"
        title="Üyeler"
        subtitle="Sektör, uzmanlık ve iletişim bilgileriyle grup üyeleri. Her sektörden yalnızca bir üye yer alır."
      />
      <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-6">
        <Card className="flex max-h-[calc(100dvh-13rem)] flex-col">
          <div className="flex gap-3 border-b border-border p-4">
            <div className="flex-1">
              <SearchBox q={q} setQ={setQ} />
            </div>
            <select className="field w-52" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori filtresi">
              <option value="">Tüm kategoriler</option>
              {cats.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-[1fr_9rem_5rem] gap-3 border-b border-border bg-muted/50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Üye</span>
            <span>Kategori</span>
            <span className="text-right">Bu ay</span>
          </div>
          <ul className="flex-1 overflow-y-auto">
            {list.map((m) => {
              const k = memberKpi(data, m.id, period);
              const active = m.id === sel;
              return (
                <li key={m.id}>
                  <button
                    onClick={() => navigate(`/uyeler/${m.id}`)}
                    className={`relative grid w-full grid-cols-[1fr_9rem_5rem] items-center gap-3 border-b border-border px-4 py-3 text-left transition-colors ${active ? 'bg-primary/5' : 'hover:bg-muted/50'}`}
                  >
                    {active && <span className="absolute inset-y-0 left-0 w-0.5 bg-primary" />}
                    <span className="flex min-w-0 items-center gap-3">
                      <Avatar member={m} size={38} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">
                          {m.name} {m.id === user?.id && <span className="font-normal text-muted-foreground">(sen)</span>}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{m.company}</span>
                      </span>
                    </span>
                    <span className="truncate text-sm font-medium text-primary">{m.category}</span>
                    <span className="text-right font-heading text-sm font-bold tabular">{k.points} <span className="text-xs font-normal text-muted-foreground">puan</span></span>
                  </button>
                </li>
              );
            })}
            {!list.length && <Empty icon={<Users size={28} />} title="Üye bulunamadı" />}
          </ul>
        </Card>
        <div className="max-h-[calc(100dvh-13rem)] overflow-y-auto">
          {sel ? <MemberDetail id={sel} /> : <Empty title="Bir üye seçin" />}
        </div>
      </div>
    </div>
  );
}

function SearchBox({ q, setQ }: { q: string; setQ: (s: string) => void }) {
  return (
    <div className="relative">
      <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <input
        className="field pl-10"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Ad, firma veya meslek ara"
        aria-label="Üye ara"
      />
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 border px-3 py-1.5 text-sm font-medium transition-colors ${
        active ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground'
      }`}
    >
      {children}
    </button>
  );
}

function MemberDetailMobile({ id }: { id: string }) {
  const navigate = useNavigate();
  return (
    <div>
      <button onClick={() => navigate(-1)} className="-ml-1 mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground">
        <ArrowLeft size={18} /> Üyeler
      </button>
      <MemberDetail id={id} />
    </div>
  );
}

/** Üye profili: kartvizit + ziyaret/yönlendirme aksiyonları + istatistikler */
export function MemberDetail({ id }: { id: string }) {
  const { memberById, user, data, groups } = useApp();
  const navigate = useNavigate();
  const [visitOpen, setVisitOpen] = useState(false);
  const m = memberById(id);
  if (!m || !user) return <Empty title="Üye bulunamadı" />;
  const self = m.id === user.id;
  const now = new Date();
  const k = memberKpi(data, m.id, currentMonth(now));
  const y = memberKpi(data, m.id, { kind: 'year', year: now.getFullYear() });
  const myVisitsToThem = data.visits
    .filter((v) => v.visitor === user.id && v.host === m.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const pending = myVisitsToThem.find((v) => v.status === 'pending');
  const group = groups.find((g) => g.id === m.group);

  return (
    <div className="space-y-4">
      <BusinessCard member={m} groupName={group?.name} />

      {!self && (
        <div className="grid grid-cols-2 gap-2">
          {pending ? (
            <div className="col-span-2 flex items-center gap-3 border border-warning/40 bg-warning/5 p-3 text-sm">
              <Clock size={18} className="shrink-0 text-warning" />
              <span>
                {formatDate(pending.date)} tarihli ziyaretin <strong>{m.name.split(' ')[0]}</strong> tarafından onay bekliyor.
              </span>
            </div>
          ) : (
            <Button size="lg" onClick={() => setVisitOpen(true)}>
              <Footprints size={18} /> Ziyarete geldim
            </Button>
          )}
          <Button size="lg" variant={pending ? 'primary' : 'outline'} className={pending ? 'col-span-2' : ''} onClick={() => navigate(`/kaydet/yonlendirme?to=${m.id}`)}>
            <Handshake size={18} /> İş yönlendir
          </Button>
        </div>
      )}

      {m.bio && (
        <Card className="p-4">
          <SectionTitle className="mb-2">Hakkında</SectionTitle>
          <p className="text-sm leading-relaxed text-muted-foreground">{m.bio}</p>
        </Card>
      )}

      <Card className="p-4">
        <SectionTitle className="mb-3">Bu ay</SectionTitle>
        <div className="grid grid-cols-4 gap-2 text-center">
          <Stat v={`${k.visitsMade}/${targets.visitsPerMonth}`} l="Ziyaret" done={k.visitsMade >= targets.visitsPerMonth} />
          <Stat v={`${k.referralsGiven}/${targets.referralsPerMonth}`} l="Yönlendirme" done={k.referralsGiven >= targets.referralsPerMonth} />
          <Stat v={String(k.guestsInvited)} l="Misafir" />
          <Stat v={String(k.points)} l="Puan" />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
          <span>Yıl içinde: <strong className="text-foreground">{y.points}</strong> puan</span>
          <span>Yönlendirdiği iş: <strong className="text-foreground">{tlCompact(y.referralAmountGiven)}</strong></span>
          <span>Stratejik ziyaret: <strong className="text-foreground">{y.strategicOrganized}/{targets.strategicPerYear}</strong></span>
        </div>
      </Card>

      {!self && myVisitsToThem.length > 0 && (
        <Card className="p-4">
          <SectionTitle className="mb-3">Ziyaretlerin</SectionTitle>
          <ul className="space-y-2 text-sm">
            {myVisitsToThem.slice(0, 5).map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3">
                <span>{formatDate(v.date, { weekday: true })}</span>
                <VisitBadge status={v.status} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="p-4">
        <SectionTitle className="mb-3">Son hareketleri</SectionTitle>
        <ActivityFeed limit={5} onlyMember={m.id} />
      </Card>

      <VisitSheet host={m} open={visitOpen} onClose={() => setVisitOpen(false)} />
    </div>
  );
}

function Stat({ v, l, done }: { v: string; l: string; done?: boolean }) {
  return (
    <div className="border border-border py-2.5">
      <p className={`font-heading text-lg font-bold tabular ${done ? 'text-success' : ''}`}>{v}</p>
      <p className="text-[11px] text-muted-foreground">{l}</p>
    </div>
  );
}

export function VisitBadge({ status }: { status: 'pending' | 'confirmed' | 'rejected' }) {
  if (status === 'confirmed') return <Badge tone="success"><Check size={12} /> Onaylandı</Badge>;
  if (status === 'pending') return <Badge tone="warning"><Clock size={12} /> Onay bekliyor</Badge>;
  return <Badge>Onaylanmadı</Badge>;
}

/** "Ziyarete geldim" bildirimi */
export function VisitSheet({ host, open, onClose }: { host: Member; open: boolean; onClose: () => void }) {
  const { api } = useApp();
  const { run, busy } = useAction();
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await run(() => api.createVisit({ host: host.id, date, note: note.trim() || undefined }), `${host.name.split(' ')[0]} onayladığında puanınız eklenecek.`);
    if (ok) {
      setNote('');
      onClose();
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Ziyarete geldim">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3 border border-border bg-background p-3">
          <Avatar member={host} size={42} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{host.name}</p>
            <p className="truncate text-sm text-muted-foreground">{host.company}</p>
          </div>
          <ChevronRight className="ml-auto text-muted-foreground" size={18} />
        </div>
        <Field label="Ziyaret tarihi">
          <input className="field" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label="Not (isteğe bağlı)" hint="Ne konuştunuz? Ev sahibi onaylarken bu notu görür.">
          <textarea className="field min-h-24" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="ör. Şantiyeyi gezdim, yeni projeyi konuştuk." />
        </Field>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {host.name.split(' ')[0]} uygulamada onayladığında ziyaret ikiniz için de sayılır ve puan kazanırsınız.
        </p>
        <Button type="submit" block size="lg" loading={busy}>
          Onaya gönder
        </Button>
      </form>
    </Sheet>
  );
}
