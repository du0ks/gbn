import { CalendarDays, CalendarPlus, ChevronDown, Clock, Instagram, Linkedin, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Reveal } from '@/components/decor';
import PageHero from '@/components/PageHero';
import { events, social } from '@/content';
import { asset } from '@/lib/paths';
import { icsHref, useUpcomingMeetings, type Meeting } from '@/lib/meetings';

export default function EventsPage() {
  const ev = events.upcoming;
  const [next, ...later] = useUpcomingMeetings();
  const [open, setOpen] = useState<string | null>(null);

  return (
    <main>
      <PageHero {...events.hero} />

      {/* SIRADAKİ BULUŞMA — büyük kart */}
      {next && (
        <section className="py-xxl">
          <div className="mx-auto max-w-content px-4 sm:px-6">
            <Reveal>
              <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-primary">
                <span className="h-2 w-2 bg-primary" aria-hidden="true" />
                {ev.label}
              </p>
            </Reveal>

            <Reveal delay={0.05}>
              <article className="mt-6 grid grid-cols-1 overflow-hidden border border-border bg-card md:grid-cols-12">
                <div className="relative flex flex-col justify-between overflow-hidden bg-secondary p-xl text-white md:col-span-4">
                  <img
                    src={asset('images/events.webp')}
                    alt=""
                    width={1920}
                    height={1281}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover opacity-30"
                  />
                  <div className="relative flex items-start gap-3">
                    <span className="font-heading text-7xl font-extrabold leading-none lg:text-8xl">{next.day}</span>
                    <span className="mt-2 flex flex-col font-heading text-xl font-bold uppercase tracking-wider">
                      {next.month}
                      <span className="text-primary">{next.year}</span>
                    </span>
                  </div>
                  <p className="relative mt-10 text-sm font-semibold uppercase tracking-widest text-white/80">
                    {next.weekday} · {next.time}
                  </p>
                </div>

                <div className="p-xl md:col-span-8">
                  <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{ev.title}</h2>
                  <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">{ev.description}</p>

                  <ol className="mt-8 grid grid-cols-1 gap-base sm:grid-cols-3">
                    {ev.program.map((step, i) => (
                      <li key={step.id} className="border-t-2 border-primary pt-4">
                        <span className="font-heading text-sm font-bold text-primary">0{i + 1}</span>
                        <h3 className="mt-1 font-heading text-lg font-bold text-foreground">{step.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-8 flex flex-col gap-6 border-t border-border pt-6 lg:flex-row lg:items-end lg:justify-between">
                    <dl className="flex flex-col gap-4 sm:flex-row sm:gap-10">
                      <Detail Icon={CalendarDays} label="Tarih" value={`${next.day} ${next.month} ${next.year}, ${next.weekday}`} />
                      <Detail Icon={Clock} label="Saat" value={next.time} />
                      <Detail Icon={MapPin} label="Mekân" value={next.location} />
                    </dl>
                    <a
                      href={icsHref(next, ev.title, ev.description)}
                      download="gbn-bulusma.ics"
                      className="inline-flex shrink-0 items-center gap-2 self-start bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-accent"
                    >
                      <CalendarPlus size={16} /> Takvime ekle
                    </a>
                  </div>
                </div>
              </article>
            </Reveal>
          </div>
        </section>
      )}

      {/* TAKVİM — küçük kartlar, üzerine gelince açılıp büyür */}
      {later.length > 0 && (
        <section className="pb-xxl">
          <div className="mx-auto max-w-content px-4 sm:px-6">
            <Reveal>
              <div className="flex items-end justify-between gap-4">
                <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{ev.calendarTitle}</h2>
                <p className="hidden text-sm text-muted-foreground lg:block">{ev.calendarHint}</p>
              </div>
            </Reveal>
            <ul className="mt-6 grid grid-cols-1 gap-base sm:grid-cols-2 lg:grid-cols-4">
              {later.map((m, i) => (
                <li key={m.id} className={`relative lg:hover:z-30 lg:focus-within:z-30 ${open === m.id ? 'z-30' : ''}`}>
                  <Reveal delay={Math.min(i, 7) * 0.04}>
                    <MeetingCard m={m} open={open === m.id} onToggle={() => setOpen(open === m.id ? null : m.id)} />
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* TAKİP ET */}
      <section className="pb-xxl">
        <div className="mx-auto max-w-content px-4 sm:px-6">
          <Reveal>
            <div className="relative flex flex-col items-start justify-between gap-8 overflow-hidden bg-primary p-xl text-primary-foreground md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="font-heading text-3xl font-bold tracking-tight">{events.follow.title}</h2>
                <p className="mt-3 leading-relaxed text-primary-foreground/85">{events.follow.description}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={social.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-white px-6 py-3 text-sm font-semibold text-primary transition-all duration-150 hover:bg-foreground hover:text-white active:scale-[0.98]"
                >
                  <Linkedin size={18} />
                  LinkedIn
                </a>
                <a
                  href={social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border-2 border-white/50 px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:border-white hover:bg-white hover:text-primary"
                >
                  <Instagram size={18} />
                  Instagram
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}

function Detail({ Icon, label, value }: { Icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon size={18} className="mt-0.5 shrink-0 text-primary" />
      <div>
        <dt className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</dt>
        <dd className="mt-1 font-medium text-foreground">{value}</dd>
      </div>
    </div>
  );
}

/**
 * Takvimdeki küçük buluşma kartı. Masaüstünde üzerine gelince (mobilde dokununca) yerinden taşmadan
 * büyür, koyu "sıradaki buluşma" görünümüne geçer ve ayrıntıları açar.
 */
function MeetingCard({ m, open, onToggle }: { m: Meeting; open: boolean; onToggle: () => void }) {
  const ev = events.upcoming;
  return (
    <div className="relative lg:h-52">
      <div
        tabIndex={0}
        role="button"
        aria-expanded={open}
        aria-label={`${m.day} ${m.month} ${m.year} buluşması`}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        className={`group/card relative cursor-pointer overflow-hidden border transition-all duration-300 ease-out focus:outline-none lg:absolute lg:inset-x-0 lg:top-0 lg:min-h-full
          lg:hover:-inset-x-3 lg:hover:-top-3 lg:hover:z-30 lg:hover:border-secondary lg:hover:bg-secondary lg:hover:text-white lg:hover:shadow-2xl
          lg:focus-visible:-inset-x-3 lg:focus-visible:-top-3 lg:focus-visible:z-30 lg:focus-visible:border-secondary lg:focus-visible:bg-secondary lg:focus-visible:text-white lg:focus-visible:shadow-2xl
          ${open ? 'z-30 border-secondary bg-secondary text-white shadow-2xl' : 'border-border bg-card text-foreground'}`}
      >
        <img
          src={asset('images/events.webp')}
          alt=""
          width={1920}
          height={1281}
          loading="lazy"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 lg:group-hover/card:opacity-30 lg:group-focus-visible/card:opacity-30 ${open ? 'opacity-30' : 'opacity-0'}`}
        />
        <span aria-hidden="true" className="absolute left-0 top-0 h-8 w-8 border-l-2 border-t-2 border-primary" />
        <div className="relative p-base">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="font-heading text-5xl font-extrabold leading-none">{m.day}</span>
              <span className="mt-1.5 flex flex-col font-heading text-sm font-bold uppercase tracking-wider">
                {m.month}
                <span className="text-primary">{m.year}</span>
              </span>
            </div>
            <ChevronDown size={18} className={`mt-1 shrink-0 opacity-50 transition-transform duration-300 lg:hidden ${open ? 'rotate-180' : ''}`} />
          </div>
          <p className="mt-4 font-heading text-lg font-bold leading-snug">{ev.title}</p>
          <p className={`mt-1.5 flex items-center gap-1.5 text-sm transition-colors lg:group-hover/card:text-white/80 ${open ? 'text-white/80' : 'text-muted-foreground'}`}>
            <Clock size={14} className="text-primary" /> {m.weekday} · {m.time}
          </p>

          <div className={`grid transition-[grid-template-rows] duration-300 ease-out lg:group-hover/card:grid-rows-[1fr] lg:group-focus-visible/card:grid-rows-[1fr] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
            <div className="overflow-hidden">
              <p className="mt-3 flex items-center gap-1.5 text-sm text-white/80">
                <MapPin size={14} className="text-primary" /> {m.location}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-white/75">{ev.description}</p>
              <ol className="mt-3 space-y-1 text-sm text-white/85">
                {ev.program.map((p, i) => (
                  <li key={p.id} className="flex gap-2">
                    <span className="font-heading font-bold text-primary">0{i + 1}</span>
                    {p.title}
                  </li>
                ))}
              </ol>
              <a
                href={icsHref(m, ev.title, ev.description)}
                download={`gbn-bulusma-${m.date}.ics`}
                onClick={(e) => e.stopPropagation()}
                className="mt-4 inline-flex items-center gap-2 bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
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
