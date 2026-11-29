import { Check, Footprints, Handshake, Landmark, Search, UserPlus, X } from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import type { Member } from '@/api/types';
import { useAction, useApp } from '@/lib/store';
import { daysUntil, today } from '@/lib/format';
import { points, targets } from '@/config/rules';
import { Avatar, Button, Card, Field, Kicker, PageHeader } from '@/components/ui';

type Kind = 'ziyaret' | 'yonlendirme' | 'misafir' | 'stratejik';

const kinds: { id: Kind; label: string; Icon: typeof Footprints; title: string; intro: string; rules: string[] }[] = [
  {
    id: 'ziyaret',
    label: 'Ziyaret',
    Icon: Footprints,
    title: 'Ziyaret bildir',
    intro: 'Bir grup üyesini yerinde (ofis, şantiye, mağaza) ziyaret ettiysen bildir. Ev sahibi onayladığında ikinize de puan gelir.',
    rules: [`Hedef: ayda ${targets.visitsPerMonth} üye ziyareti`, `Onaylanan ziyaret: ikinize de +${points.visitConfirmed} puan`, 'Aynı üyeye aynı gün tek ziyaret bildirilebilir'],
  },
  {
    id: 'yonlendirme',
    label: 'Yönlendirme',
    Icon: Handshake,
    title: 'İş yönlendir',
    intro: 'Bir müşteriyi, projeyi veya kontağı grup üyesine yönlendir. Üye “aldım” dediğinde yönlendirme hedefe sayılır.',
    rules: [`Hedef: ayda ${targets.referralsPerMonth} iş yönlendirmesi`, `Teyit edilen yönlendirme: +${points.referralAccepted} puan`, `İşe dönüşürse ek +${points.referralWon} puan ve tutar KPI'ye yazılır`],
  },
  {
    id: 'misafir',
    label: 'Misafir',
    Icon: UserPlus,
    title: 'Misafir davet et',
    intro: 'Toplantıya getireceğin misafiri kaydet. Misafirler gruba yeni üye ve yeni iş fırsatı getirir.',
    rules: [`Davet kaydı: +${points.guestInvited} puan`, `Misafir toplantıya katılırsa: +${points.guestAttended} puan`, 'Katılımı toplantı sonrası işaretlenir'],
  },
  {
    id: 'stratejik',
    label: 'Stratejik',
    Icon: Landmark,
    title: 'Stratejik ziyaret organize et',
    intro: 'Grupla birlikte bir kuruma, büyük firmaya veya sektör kuruluşuna ziyaret planla.',
    rules: [`Hedef: yılda ${targets.strategicPerYear} stratejik ziyaret`, `Tamamlandığında organizatöre +${points.strategicDone} puan`, `Katılan her üyeye +${points.strategicParticipant} puan`],
  },
];

export default function RecordPage() {
  const { type } = useParams();
  const kind = (kinds.find((k) => k.id === type) ?? kinds[0])!;

  const form = {
    ziyaret: <VisitForm />,
    yonlendirme: <ReferralForm />,
    misafir: <GuestForm />,
    stratejik: <StrategicForm />,
  }[kind.id];

  return (
    <div>
      <PageHeader kicker="Yeni kayıt" title={kind.title} />
      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
        {kinds.map((k) => (
          <Link
            key={k.id}
            to={`/kaydet/${k.id}`}
            replace
            className={`inline-flex shrink-0 items-center gap-2 border px-3.5 py-2 text-sm font-semibold transition-colors ${
              k.id === kind.id ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            <k.Icon size={16} /> {k.label}
          </Link>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
        <Card className="p-4 lg:p-8" accent>
          <p className="mb-6 text-sm leading-relaxed text-muted-foreground lg:hidden">{kind.intro}</p>
          {form}
        </Card>
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="bg-secondary p-6 text-white">
              <Kicker className="text-white/70">Nasıl çalışır?</Kicker>
              <p className="mt-3 leading-relaxed text-white/85">{kind.intro}</p>
              <ul className="mt-5 space-y-2.5 border-t border-white/15 pt-5 text-sm">
                {kind.rules.map((r) => (
                  <li key={r} className="flex gap-2.5">
                    <Check size={16} className="mt-0.5 shrink-0 text-primary" />
                    <span className="text-white/85">{r}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="px-1 text-xs leading-relaxed text-muted-foreground">
              KPI'ler her ay grup yönetimi tarafından değerlendirilir. Hedeflerin altında kalan üyelikler gözden geçirilir.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Aranabilir üye seçici */
function MemberPicker({ value, onChange, exclude = [], label = 'Üye' }: { value: string; onChange: (id: string) => void; exclude?: string[]; label?: string }) {
  const { data, memberById } = useApp();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(!value);
  const selected = value ? memberById(value) : undefined;
  const list = useMemo(() => {
    const n = q.toLocaleLowerCase('tr');
    return data.members
      .filter((m) => m.status === 'active' && !exclude.includes(m.id))
      .filter((m) => !n || `${m.name} ${m.company} ${m.category}`.toLocaleLowerCase('tr').includes(n))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }, [data.members, q, exclude]);

  if (selected && !open)
    return (
      <div>
        <span className="label">{label}</span>
        <div className="flex items-center gap-3 border border-primary bg-primary/5 p-3">
          <Avatar member={selected} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{selected.name}</p>
            <p className="truncate text-sm text-muted-foreground">{selected.category} · {selected.company}</p>
          </div>
          <button type="button" onClick={() => setOpen(true)} className="text-sm font-semibold text-primary">
            Değiştir
          </button>
        </div>
      </div>
    );

  return (
    <div>
      <span className="label">{label}</span>
      <div className="border border-border bg-card">
        <div className="relative border-b border-border">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input className="w-full bg-transparent py-3 pl-9 pr-3 focus:outline-none" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ad, firma veya meslek ara" aria-label={`${label} ara`} />
        </div>
        <ul className="max-h-64 overflow-y-auto">
          {list.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(m.id);
                  setOpen(false);
                  setQ('');
                }}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted"
              >
                <Avatar member={m} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{m.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{m.category}</span>
                </span>
              </button>
            </li>
          ))}
          {!list.length && <li className="px-3 py-4 text-center text-sm text-muted-foreground">Sonuç yok</li>}
        </ul>
      </div>
    </div>
  );
}

function FormActions({ busy, label }: { busy: boolean; label: string }) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
      <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
        Vazgeç
      </Button>
      <Button type="submit" size="lg" loading={busy}>
        {label}
      </Button>
    </div>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
}

function VisitForm() {
  const { api, user } = useApp();
  const { run, busy } = useAction();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [host, setHost] = useState(params.get('to') ?? '');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!host) return;
    const r = await run(() => api.createVisit({ host, date, note: note.trim() || undefined }), 'Ziyaret onaya gönderildi.');
    if (r) navigate('/aktivite?sekme=ziyaret');
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <MemberPicker value={host} onChange={setHost} exclude={user ? [user.id] : []} label="Kimi ziyaret ettin?" />
      <Field label="Ziyaret tarihi">
        <input className="field" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
      </Field>
      <Field label="Not (isteğe bağlı)" hint="Ev sahibi onaylarken bu notu görür.">
        <textarea className="field min-h-24" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="ör. Ofisini gezdim, yeni projeyi konuştuk." />
      </Field>
      <FormActions busy={busy || !host} label="Onaya gönder" />
    </form>
  );
}

function ReferralForm() {
  const { api, user } = useApp();
  const { run, busy } = useAction();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [to, setTo] = useState(params.get('to') ?? '');
  const [f, setF] = useState({ clientName: '', clientPhone: '', description: '', amount: '' });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!to) return;
    const r = await run(
      () =>
        api.createReferral({
          to,
          clientName: f.clientName.trim(),
          clientPhone: f.clientPhone.trim() || undefined,
          description: f.description.trim(),
          estimatedAmount: f.amount ? Number(f.amount) : undefined,
        }),
      'Yönlendirme gönderildi.',
    );
    if (r) navigate('/aktivite?sekme=yonlendirme');
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <MemberPicker value={to} onChange={setTo} exclude={user ? [user.id] : []} label="Kime yönlendiriyorsun?" />
      <Grid>
        <Field label="Müşteri / iş adı">
          <input className="field" value={f.clientName} onChange={(e) => setF({ ...f, clientName: e.target.value })} required placeholder="ör. Çayyolu Villa Projesi" />
        </Field>
        <Field label="Müşteri telefonu (isteğe bağlı)">
          <input className="field" type="tel" inputMode="tel" value={f.clientPhone} onChange={(e) => setF({ ...f, clientPhone: e.target.value })} />
        </Field>
      </Grid>
      <Field label="Açıklama">
        <textarea className="field min-h-24" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} required placeholder="İhtiyaç ne, kimle görüşülmeli, ne zaman?" />
      </Field>
      <Field label="Tahmini iş tutarı (TL, isteğe bağlı)">
        <input className="field" inputMode="numeric" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/\D/g, '') })} placeholder="ör. 500000" />
      </Field>
      <FormActions busy={busy || !to} label="Yönlendirmeyi gönder" />
    </form>
  );
}

function GuestForm() {
  const { api, events } = useApp();
  const { run, busy } = useAction();
  const navigate = useNavigate();
  const upcoming = events.filter((e) => daysUntil(e.date.slice(0, 10)) >= 0).sort((a, b) => a.date.localeCompare(b.date));
  const [f, setF] = useState({ name: '', company: '', category: '', phone: '', email: '', eventDate: upcoming[0]?.date.slice(0, 10) ?? today() });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = await run(
      () => api.createGuest({ ...f, company: f.company || undefined, category: f.category || undefined, phone: f.phone || undefined, email: f.email || undefined }),
      'Misafir kaydedildi.',
    );
    if (r) navigate('/aktivite?sekme=misafir');
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <Grid>
        <Field label="Misafirin adı soyadı">
          <input className="field" value={f.name} onChange={set('name')} required />
        </Field>
        <Field label="Firma">
          <input className="field" value={f.company} onChange={set('company')} />
        </Field>
        <Field label="Meslek / kategori">
          <input className="field" value={f.category} onChange={set('category')} placeholder="ör. Vinç Kiralama" />
        </Field>
        <Field label="Telefon">
          <input className="field" type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} />
        </Field>
        <Field label="E-posta">
          <input className="field" type="email" value={f.email} onChange={set('email')} />
        </Field>
        <Field label="Hangi toplantıya?">
          {upcoming.length ? (
            <select className="field" value={f.eventDate} onChange={set('eventDate')}>
              {upcoming.map((e) => (
                <option key={e.id} value={e.date.slice(0, 10)}>
                  {e.date.slice(0, 10).split('-').reverse().join('.')} · {e.title}
                </option>
              ))}
            </select>
          ) : (
            <input className="field" type="date" value={f.eventDate} onChange={set('eventDate')} required />
          )}
        </Field>
      </Grid>
      <FormActions busy={busy} label="Misafiri kaydet" />
    </form>
  );
}

function StrategicForm() {
  const { api, user, data } = useApp();
  const { run, busy } = useAction();
  const navigate = useNavigate();
  const [f, setF] = useState({ title: '', place: '', date: '', description: '' });
  const [participants, setParticipants] = useState<string[]>([]);
  const others = data.members.filter((m) => m.status === 'active' && m.id !== user?.id).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  const toggle = (id: string) => setParticipants((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = await run(() => api.createStrategicVisit({ ...f, description: f.description || undefined, participants }), 'Stratejik ziyaret planlandı.');
    if (r) navigate('/aktivite?sekme=stratejik');
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label="Ziyaretin adı">
        <input className="field" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required placeholder="ör. Ticaret Odası İnşaat Meclisi ziyareti" />
      </Field>
      <Grid>
        <Field label="Yer / kurum">
          <input className="field" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} required />
        </Field>
        <Field label="Tarih">
          <input className="field" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required />
        </Field>
      </Grid>
      <Field label="Amaç / açıklama">
        <textarea className="field min-h-20" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </Field>
      <div>
        <span className="label">Katılacak üyeler ({participants.length})</span>
        <div className="flex flex-wrap gap-2">
          {others.map((m: Member) => {
            const on = participants.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggle(m.id)}
                aria-pressed={on}
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-sm transition-colors ${on ? 'border-primary bg-primary text-white' : 'border-border bg-card hover:border-foreground/30'}`}
              >
                {on ? <Check size={14} /> : null}
                {m.name}
                {on && <X size={12} className="opacity-70" />}
              </button>
            );
          })}
        </div>
      </div>
      <FormActions busy={busy} label="Planla" />
    </form>
  );
}
