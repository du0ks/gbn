import { CalendarPlus, ChevronDown, Clock, MapPin, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import type { GbnEvent } from '@/api/types';
import { useApp } from '@/lib/store';
import { daysUntil, formatDate, monthName, parseDate } from '@/lib/format';
import { Button, Card, Empty, Kicker, PageHeader } from '@/components/ui';
import { CONTACT } from '@/config/env';

const weekdays = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const img = import.meta.env.BASE_URL + 'images/events.webp';

export const timeRange = (e: GbnEvent) => (e.startTime ? `${e.startTime}${e.endTime ? '–' + e.endTime : ''}` : 'Saat duyuruda açıklanacak');

function icsFor(e: GbnEvent) {
  const d = e.date.replace(/-/g, '');
  const t = (x?: string) => (x ? x.replace(':', '') + '00' : '');
  const timed = !!e.startTime;
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GBN//TR', 'BEGIN:VEVENT',
    `UID:${e.id}@gbntr.com`,
    timed ? `DTSTART:${d}T${t(e.startTime)}` : `DTSTART;VALUE=DATE:${d}`,
    ...(timed && e.endTime ? [`DTEND:${d}T${t(e.endTime)}`] : []),
    `SUMMARY:${e.title}`, `LOCATION:${e.location}`,
    `DESCRIPTION:${e.description.replace(/\n/g, '\\n')}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
}

export default function EventsPage() {
  const { events } = useApp();
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = sorted.filter((e) => daysUntil(e.date) >= 0);
  const past = sorted.filter((e) => daysUntil(e.date) < 0).reverse();
  const [next, ...later] = upcoming;
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div>
      <PageHeader
        kicker="Etkinlikler"
        title={<>Yüz yüze tanış, <span className="text-primary">birlikte büyü.</span></>}
        subtitle={`GBN üyeleri her ay Cumartesi sabahı ${next ? timeRange(next) : ''} arasında networking buluşmasında bir araya gelir.`}
      />

      {!next && <Empty title="Planlanmış etkinlik yok" text="Yeni buluşmalar duyurulduğunda burada görünecek." />}

      {next && (
        <div className="lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-6">
          <div className="relative overflow-hidden bg-secondary text-white">
            <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
            <div className="relative p-6 lg:p-10">
              <p className="kicker text-primary"><span className="h-1.5 w-1.5 bg-primary" /> Sıradaki buluşma · {daysUntil(next.date) === 0 ? 'bugün' : `${daysUntil(next.date)} gün kaldı`}</p>
              <DateBlock date={next.date} big />
              <h2 className="mt-5 font-heading text-2xl font-bold lg:text-3xl">{next.title}</h2>
              <p className="mt-3 max-w-xl leading-relaxed text-white/80">{next.description}</p>
              <div className="mt-5 flex flex-col gap-2 text-sm text-white/85 sm:flex-row sm:flex-wrap sm:gap-x-6">
                <span className="flex items-center gap-2"><Clock size={16} className="text-primary" /> {formatDate(next.date, { weekday: true })} · {timeRange(next)}</span>
                <span className="flex items-center gap-2"><MapPin size={16} className="text-primary" /> {next.location}</span>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={icsFor(next)} download="gbn-bulusma.ics">
                  <Button variant="white"><CalendarPlus size={16} /> Takvime ekle</Button>
                </a>
                <Link to="/kaydet/misafir">
                  <Button variant="primary"><UserPlus size={16} /> Misafir getir</Button>
                </Link>
              </div>
            </div>
          </div>

          {next.program && (
            <Card className="mt-4 p-5 lg:mt-0 lg:p-8">
              <Kicker>Program · {timeRange(next)}</Kicker>
              <ol className="mt-5">
                {next.program.map((p, i) => (
                  <li key={p.title} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < next.program!.length - 1 && <span className="absolute bottom-0 left-5 top-10 border-l-2 border-dashed border-primary/40" />}
                    <span className="w-10 shrink-0 font-heading text-2xl font-extrabold leading-none text-primary">0{i + 1}</span>
                    <div>
                      <p className="font-heading font-bold">{p.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">
                Mekân duyuruda açıklanacak. Sorular için: <a className="font-semibold text-primary" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              </p>
            </Card>
          )}
        </div>
      )}

      {later.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 className="font-heading text-lg font-bold lg:text-xl">Buluşma takvimi</h2>
            <p className="hidden text-sm text-muted-foreground lg:block">Ayrıntılar için kartın üzerine gelin</p>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4 xl:grid-cols-4">
            {later.map((e) => (
              <li key={e.id}>
                <ExpandingEventCard e={e} open={open === e.id} onToggle={() => setOpen(open === e.id ? null : e.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {past.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-heading text-lg font-bold text-muted-foreground">Geçmiş buluşmalar</h2>
          <ul className="grid grid-cols-1 gap-3 opacity-60 sm:grid-cols-2 lg:grid-cols-4">
            {past.map((e) => (
              <li key={e.id} className="flex items-center gap-3 border border-border bg-card p-3 text-sm">
                <span className="font-heading font-bold">{formatDate(e.date)}</span>
                <span className="truncate text-muted-foreground">{e.title}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function DateBlock({ date, big }: { date: string; big?: boolean }) {
  const d = parseDate(date);
  return (
    <div className={`flex items-start gap-3 ${big ? 'mt-5' : ''}`}>
      <span className={`font-heading font-extrabold leading-none ${big ? 'text-7xl lg:text-8xl' : 'text-5xl'}`}>{d.getDate()}</span>
      <span className={`mt-1.5 flex flex-col font-heading font-bold uppercase tracking-wider ${big ? 'text-lg' : 'text-sm'}`}>
        {monthName(d.getMonth() + 1)}
        <span className="text-primary">{d.getFullYear()}</span>
      </span>
    </div>
  );
}

/**
 * Küçük etkinlik kartı. Masaüstünde fareyle üzerine gelince (mobilde dokununca) yerinden taşmadan
 * büyüyüp koyu "sıradaki buluşma" görünümüne geçer ve ayrıntıları açar.
 */
function ExpandingEventCard({ e, open, onToggle }: { e: GbnEvent; open: boolean; onToggle: () => void }) {
  const d = parseDate(e.date);
  return (
    <div className="relative lg:h-48">
      <div
        tabIndex={0}
        role="button"
        aria-expanded={open}
        onClick={onToggle}
        onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), onToggle())}
        className={`group/card relative cursor-pointer overflow-hidden border transition-all duration-300 ease-out focus:outline-none lg:absolute lg:inset-x-0 lg:top-0 lg:min-h-full
          lg:hover:-inset-x-3 lg:hover:-top-3 lg:hover:z-30 lg:hover:border-secondary lg:hover:bg-secondary lg:hover:text-white lg:hover:shadow-2xl
          lg:focus-visible:-inset-x-3 lg:focus-visible:-top-3 lg:focus-visible:z-30 lg:focus-visible:border-secondary lg:focus-visible:bg-secondary lg:focus-visible:text-white lg:focus-visible:shadow-2xl
          ${open ? 'z-30 border-secondary bg-secondary text-white shadow-2xl' : 'border-border bg-card'}`}
      >
        <img
          src={img}
          alt=""
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 lg:group-hover/card:opacity-25 lg:group-focus-visible/card:opacity-25 ${open ? 'opacity-25' : 'opacity-0'}`}
        />
        <span aria-hidden="true" className="absolute left-0 top-0 h-6 w-6 border-l-2 border-t-2 border-primary" />
        <div className="relative p-5">
          <div className="flex items-start justify-between gap-3">
            <DateBlock date={e.date} />
            <ChevronDown size={18} className={`mt-1 shrink-0 opacity-50 transition-transform duration-300 lg:hidden ${open ? 'rotate-180' : ''}`} />
          </div>
          <p className="mt-3 font-heading font-bold leading-snug">{e.title}</p>
          <p className={`mt-1.5 flex items-center gap-1.5 text-sm transition-colors lg:group-hover/card:text-white/80 ${open ? 'text-white/80' : 'text-muted-foreground'}`}>
            <Clock size={14} className="text-primary" /> {weekdays[d.getDay()]} · {timeRange(e)}
          </p>

          {/* açılan ayrıntılar */}
          <div className={`grid transition-[grid-template-rows] duration-300 ease-out lg:group-hover/card:grid-rows-[1fr] lg:group-focus-visible/card:grid-rows-[1fr] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
            <div className="overflow-hidden">
              <p className="mt-3 flex items-center gap-1.5 text-sm text-white/80"><MapPin size={14} className="text-primary" /> {e.location}</p>
              <p className="mt-3 text-sm leading-relaxed text-white/75">{e.description}</p>
              {e.program && (
                <ol className="mt-3 space-y-1 text-sm text-white/85">
                  {e.program.map((p, i) => (
                    <li key={p.title} className="flex gap-2"><span className="font-heading font-bold text-primary">0{i + 1}</span>{p.title}</li>
                  ))}
                </ol>
              )}
              <a
                href={icsFor(e)}
                download={`gbn-bulusma-${e.date}.ics`}
                onClick={(ev) => ev.stopPropagation()}
                className="mt-4 inline-flex items-center gap-2 bg-white px-3.5 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-white"
              >
                <CalendarPlus size={15} /> Takvime ekle
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
