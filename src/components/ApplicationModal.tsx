import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { application } from '@/content';
import { link } from '@/lib/paths';

const OPEN_EVENT = 'gbn:apply';

/** Başvuru formunu açar (Üye Ol / Başvuru Formu butonları bunu çağırır). */
export function openApplication() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Başvurular `VITE_API_URL` tanımlıysa sunucudaki `applications` koleksiyonuna kaydedilir (bkz. server/).
 * Sunucu henüz yokken form, başvuruyu hazır bir e-posta olarak açar; böylece hiçbir başvuru kaybolmaz.
 */
const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ?? '';

type Status = 'idle' | 'sending' | 'sent' | 'error';

const empty = { name: '', phone: '', email: '', category: '', message: '' };

export default function ApplicationModal() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [kvkk, setKvkk] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOpen = () => {
      setStatus('idle');
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => firstField.current?.focus(), 120);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
  }, [open]);

  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!kvkk) return;
    setStatus('sending');
    const data = { ...form, kvkk: true, source: 'gbntr.com' };
    try {
      if (API_URL) {
        const res = await fetch(`${API_URL}/api/collections/applications/records`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error(String(res.status));
      } else {
        const body = [
          `Ad Soyad: ${form.name}`,
          `Telefon: ${form.phone}`,
          `E-posta: ${form.email}`,
          `Başvurulan kategori: ${form.category}`,
          form.message ? `\n${application.fields.message}:\n${form.message}` : '',
          `\nKVKK: ${application.kvkk.label} (onaylandı)`,
        ].join('\n');
        window.location.href = `mailto:${application.mailTo}?subject=${encodeURIComponent('GBN üyelik başvurusu: ' + form.name)}&body=${encodeURIComponent(body)}`;
      }
      setStatus('sent');
      setForm(empty);
      setKvkk(false);
    } catch {
      setStatus('error');
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="apply"
          className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="absolute inset-0 bg-secondary/50 backdrop-blur-md" onClick={() => setOpen(false)} aria-hidden="true" />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="apply-title"
            className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden bg-background shadow-2xl"
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <span aria-hidden="true" className="absolute left-0 top-0 h-10 w-10 border-l-4 border-t-4 border-primary" />
            <div className="flex items-start justify-between gap-4 border-b border-border px-6 pb-4 pt-6 sm:px-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">{application.kicker}</p>
                <h2 id="apply-title" className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">
                  {application.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="-mr-2 p-2 text-muted-foreground transition-colors hover:text-primary"
                aria-label="Kapat"
              >
                <X size={22} />
              </button>
            </div>

            {status === 'sent' ? (
              <div className="px-6 py-10 text-center sm:px-8">
                <CheckCircle2 size={48} className="mx-auto text-primary" />
                <p className="mt-4 font-heading text-xl font-bold text-foreground">{application.success.title}</p>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {API_URL ? application.success.text : application.success.mailText}
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-6 inline-flex items-center bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-accent"
                >
                  Tamam
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="overflow-y-auto px-6 py-6 sm:px-8">
                <p className="text-sm leading-relaxed text-muted-foreground">{application.intro}</p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label={application.fields.name} required className="sm:col-span-2">
                    <input ref={firstField} required autoComplete="name" value={form.name} onChange={set('name')} className={inputClass} />
                  </Field>
                  <Field label={application.fields.phone} required>
                    <input
                      required
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      pattern="[0-9 +()\-]{10,}"
                      title="Geçerli bir telefon numarası girin"
                      placeholder="05xx xxx xx xx"
                      value={form.phone}
                      onChange={set('phone')}
                      className={inputClass}
                    />
                  </Field>
                  <Field label={application.fields.email} required>
                    <input required type="email" autoComplete="email" value={form.email} onChange={set('email')} className={inputClass} />
                  </Field>
                  <Field label={application.fields.category} required hint={application.fields.categoryHint} className="sm:col-span-2">
                    <input required value={form.category} onChange={set('category')} className={inputClass} />
                  </Field>
                  <Field label={application.fields.message} className="sm:col-span-2">
                    <textarea rows={3} maxLength={2000} value={form.message} onChange={set('message')} className={inputClass + ' resize-y'} />
                  </Field>
                </div>

                <p className="mt-5 border-l-2 border-primary bg-muted/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                  {application.privacy}
                </p>

                <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-foreground">
                  <input
                    type="checkbox"
                    required
                    checked={kvkk}
                    onChange={(e) => setKvkk(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--primary))]"
                  />
                  <span>
                    <a href={link(application.kvkk.href)} target="_blank" rel="noopener noreferrer" className="font-medium underline decoration-primary/50 underline-offset-2 hover:text-primary">
                      {application.kvkk.label}
                    </a>
                  </span>
                </label>

                {status === 'error' && (
                  <p className="mt-4 text-sm font-medium text-primary" role="alert">
                    {application.error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!kvkk || status === 'sending'}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary"
                >
                  {status === 'sending' && <Loader2 size={18} className="animate-spin" />}
                  Gönder
                </button>
                {!kvkk && <p className="mt-2 text-center text-xs text-muted-foreground">{application.kvkk.required}</p>}
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const inputClass =
  'mt-1.5 block w-full border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:ring-1 focus:ring-primary';

function Field({
  label,
  required,
  hint,
  className = '',
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="text-sm font-medium text-foreground">
        {label}
        {required && <span className="text-primary">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}
