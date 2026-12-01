import PageHero from '@/components/PageHero';
import { kvkk, type KvkkBlock } from '@/kvkk';

export default function KvkkPage() {
  return (
    <main>
      <PageHero
        badge={kvkk.short}
        titleLine="Kişisel verileriniz"
        titleAccent="güvende."
        subtitle="GBN’nin kişisel verilerinizi nasıl topladığını, kullandığını ve koruduğunu bu sayfada bulabilirsiniz."
      />

      <section className="py-xxl">
        <div className="mx-auto grid max-w-content grid-cols-1 gap-xl px-4 sm:px-6 lg:grid-cols-12">
          <nav aria-label="İçindekiler" className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-28">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">İçindekiler</p>
              <ol className="mt-4 space-y-2 border-l border-border text-sm">
                {kvkk.sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="-ml-px block border-l-2 border-transparent pl-4 text-muted-foreground transition-colors hover:border-primary hover:text-foreground">
                      {s.title.replace(/^[IVX]+\.\s*/, '')}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>

          <article className="max-w-3xl lg:col-span-9">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{kvkk.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">Son güncelleme: {kvkk.updated}</p>
            <div className="mt-6 space-y-4 leading-relaxed text-foreground/85">
              {kvkk.intro.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>

            {kvkk.sections.map((s) => (
              <section key={s.id} id={s.id} className="mt-10 scroll-mt-28 border-t border-border pt-8">
                <h3 className="font-heading text-xl font-bold text-foreground">{s.title}</h3>
                <div className="mt-4 space-y-4 leading-relaxed text-foreground/85">
                  {s.blocks.map((b, i) => (
                    <Block key={i} b={b} />
                  ))}
                </div>
              </section>
            ))}

            <p className="mt-12 border-l-4 border-primary bg-muted px-5 py-4 text-sm text-muted-foreground">
              Sorularınız ve talepleriniz için:{' '}
              <a href={`mailto:${kvkk.email}`} className="font-semibold text-primary hover:underline">
                {kvkk.email}
              </a>
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}

function Block({ b }: { b: KvkkBlock }) {
  if (typeof b === 'string') return <p>{b}</p>;
  if ('list' in b)
    return (
      <ul className="space-y-2">
        {b.list.map((li, i) => (
          <li key={i} className="flex gap-3">
            <span className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-primary" aria-hidden="true" />
            <span>{li}</span>
          </li>
        ))}
      </ul>
    );
  return (
    <dl className="divide-y divide-border border border-border">
      {b.table.map(([k, v]) => (
        <div key={k} className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
          <dt className="text-sm font-semibold text-foreground">{k}</dt>
          <dd className="text-sm text-muted-foreground">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
