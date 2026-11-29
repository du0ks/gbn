import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Member } from '@/api/types';
import { initials } from '@/lib/format';
import { useIsDesktop } from '@/lib/store';

type Variant = 'primary' | 'outline' | 'ghost' | 'dark' | 'white';
const variants: Record<Variant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-accent',
  outline: 'border-2 border-foreground/15 bg-card text-foreground hover:border-primary hover:text-primary',
  ghost: 'text-foreground hover:bg-muted',
  dark: 'bg-secondary text-secondary-foreground hover:bg-black',
  white: 'bg-white text-primary hover:bg-foreground hover:text-white',
};

export function Button({
  variant = 'primary',
  size = 'md',
  block,
  loading,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; block?: boolean; loading?: boolean }) {
  const sz = size === 'sm' ? 'px-3.5 py-2 text-sm' : size === 'lg' ? 'px-6 py-3.5 text-base' : 'px-5 py-2.5 text-sm';
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${sz} ${block ? 'w-full' : ''} ${className}`}
    >
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} aria-hidden="true" />;
}

/** gbntr.com'daki kart dili: düz kenar, ince çerçeve, hover'da kırmızı köşe */
export function Card({ children, className = '', accent }: { children: ReactNode; className?: string; accent?: boolean }) {
  return (
    <div className={`group relative border border-border bg-card ${className}`}>
      {accent && (
        <span aria-hidden="true" className="pointer-events-none absolute -left-px -top-px h-6 w-6 border-l-2 border-t-2 border-primary" />
      )}
      {children}
    </div>
  );
}

export function SectionTitle({ children, action, className = '' }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={`flex items-end justify-between gap-4 ${className}`}>
      <h2 className="font-heading text-lg font-bold tracking-tight text-foreground lg:text-xl">{children}</h2>
      {action}
    </div>
  );
}

export function Kicker({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p className={`kicker ${className}`}>
      <span className="h-1.5 w-1.5 bg-primary" aria-hidden="true" />
      {children}
    </p>
  );
}

const avatarColors = ['bg-primary', 'bg-secondary', 'bg-accent', 'bg-[#8a1c1c]', 'bg-[#3a3a3a]'];
export function Avatar({ member, size = 40, className = '' }: { member: Pick<Member, 'name' | 'avatar'>; size?: number; className?: string }) {
  const color = avatarColors[[...member.name].reduce((a, c) => a + c.charCodeAt(0), 0) % avatarColors.length];
  const style = { width: size, height: size, fontSize: Math.max(11, size * 0.36) };
  if (member.avatar)
    return <img src={member.avatar} alt="" style={style} className={`shrink-0 object-cover ${className}`} />;
  return (
    <span
      style={style}
      className={`inline-flex shrink-0 items-center justify-center font-heading font-bold text-white ${color} ${className}`}
      aria-hidden="true"
    >
      {initials(member.name)}
    </span>
  );
}

export function Badge({ children, tone = 'muted', className = '' }: { children: ReactNode; tone?: 'muted' | 'primary' | 'success' | 'warning' | 'dark'; className?: string }) {
  const tones = {
    muted: 'bg-muted text-muted-foreground',
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    dark: 'bg-secondary text-secondary-foreground',
  };
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold ${tones[tone]} ${className}`}>{children}</span>;
}

export function Progress({ value, target, className = '' }: { value: number; target: number; className?: string }) {
  const pct = Math.min(100, (value / Math.max(target, 1)) * 100);
  const done = value >= target;
  return (
    <div className={`h-1.5 w-full bg-muted ${className}`} role="progressbar" aria-valuemin={0} aria-valuemax={target} aria-valuenow={value}>
      <motion.div
        className={`h-full ${done ? 'bg-success' : 'bg-primary'}`}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
    </div>
  );
}

/** Dairesel ilerleme göstergesi (hedef halkası) */
export function Ring({ value, target, size = 76, stroke = 7, children }: { value: number; target: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, value / Math.max(target, 1));
  const done = value >= target;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={done ? 'hsl(var(--success))' : 'hsl(var(--primary))'}
          strokeWidth={stroke}
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      {icon && <div className="mb-3 text-primary/70">{icon}</div>}
      <p className="font-heading font-bold text-foreground">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Mobilde alttan açılan sayfa, masaüstünde ortada pencere */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const desktop = useIsDesktop();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center lg:items-center" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div
            className="absolute inset-0 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="relative max-h-[90dvh] w-full overflow-y-auto bg-card pb-safe lg:max-w-lg lg:pb-0"
            initial={desktop ? { opacity: 0, scale: 0.96 } : { y: '100%' }}
            animate={desktop ? { opacity: 1, scale: 1 } : { y: 0 }}
            exit={desktop ? { opacity: 0, scale: 0.96 } : { y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-5 py-4">
              <h2 className="font-heading text-lg font-bold">{title}</h2>
              <button onClick={onClose} className="-mr-2 p-2 text-muted-foreground hover:text-foreground" aria-label="Kapat">
                <X size={20} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function MemberLink({ id, name, className = '' }: { id: string; name: string; className?: string }) {
  return (
    <Link to={`/uyeler/${id}`} className={`font-semibold text-foreground hover:text-primary ${className}`}>
      {name}
    </Link>
  );
}

/** Sayfa başlığı: masaüstünde büyük başlık + açıklama, mobilde kompakt */
export function PageHeader({ kicker, title, subtitle, actions }: { kicker?: string; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-4 lg:mb-8 lg:flex-row lg:items-end lg:justify-between">
      <div>
        {kicker && <Kicker className="mb-2 hidden lg:inline-flex">{kicker}</Kicker>}
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground lg:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground lg:mt-2 lg:text-base">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className = '' }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string }) {
  return (
    <div className={`no-scrollbar flex overflow-x-auto border-b border-border ${className}`} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`relative shrink-0 px-4 py-3 text-sm font-semibold transition-colors ${
            value === o.value ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {o.label}
          {value === o.value && <motion.span layoutId={`seg-${options.map((x) => x.value).join()}`} className="absolute inset-x-0 -bottom-px h-0.5 bg-primary" />}
        </button>
      ))}
    </div>
  );
}
