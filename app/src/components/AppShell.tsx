import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  CalendarDays,
  Footprints,
  Handshake,
  Home,
  IdCard,
  Plus,
  ShieldCheck,
  Trophy,
  UserPlus,
  Users,
  Landmark,
  History,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useApp } from '@/lib/store';
import { Avatar, Sheet } from './ui';
import { roleLabel } from '@/lib/format';
import DemoBar from './DemoBar';

const base = import.meta.env.BASE_URL;

export const quickActions: { to: string; label: string; desc: string; Icon: LucideIcon }[] = [
  { to: '/kaydet/ziyaret', label: 'Ziyaret bildir', desc: 'Bir üyeyi yerinde ziyaret ettim', Icon: Footprints },
  { to: '/kaydet/yonlendirme', label: 'İş yönlendir', desc: 'Bir üyeye müşteri / iş gönder', Icon: Handshake },
  { to: '/kaydet/misafir', label: 'Misafir davet et', desc: 'Toplantıya misafir getiriyorum', Icon: UserPlus },
  { to: '/kaydet/stratejik', label: 'Stratejik ziyaret', desc: 'Grup ziyareti organize et', Icon: Landmark },
];

const mainNav = [
  { to: '/', label: 'Panom', Icon: Home, end: true },
  { to: '/uyeler', label: 'Üyeler', Icon: Users },
  { to: '/aktivite', label: 'Aktivitem', Icon: History },
  { to: '/siralama', label: 'Sıralama', Icon: Trophy },
  { to: '/etkinlikler', label: 'Etkinlikler', Icon: CalendarDays },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const { user, notifications, isManager, data, groups } = useApp();
  const [actionsOpen, setActionsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const unread = notifications.filter((n) => !n.read).length;
  const pendingApprovals = user ? data.visits.filter((v) => v.host === user.id && v.status === 'pending').length : 0;
  const pendingApplications = data.members.filter((m) => m.status === 'pending').length;
  if (!user) return null;

  return (
    <div className="min-h-dvh lg:flex">
      {/* ---------------- MASAÜSTÜ: yan menü ---------------- */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 xl:w-72 flex-col border-r border-border bg-card lg:flex">
        <Link to="/" className="block border-b border-border px-6 py-5" aria-label="GBN ana sayfa">
          <img src={base + 'logo-wide.webp'} alt="GBN — Güç Birliği Networking" className="h-14 w-auto" />
        </Link>

        <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Ana menü">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Menü</p>
          {mainNav.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative mb-0.5 flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute inset-y-1 left-0 w-0.5 bg-primary" />}
                  <Icon size={18} className={isActive ? 'text-primary' : ''} />
                  {label}
                  {to === '/' && pendingApprovals > 0 && <Count n={pendingApprovals} />}
                </>
              )}
            </NavLink>
          ))}
          {isManager && (
            <NavLink
              to="/yonetim"
              className={({ isActive }) =>
                `relative mb-0.5 flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute inset-y-1 left-0 w-0.5 bg-primary" />}
                  <ShieldCheck size={18} className={isActive ? 'text-primary' : ''} />
                  Yönetim
                  {pendingApplications > 0 && <Count n={pendingApplications} />}
                </>
              )}
            </NavLink>
          )}

          <p className="mt-6 px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Hızlı kayıt</p>
          {quickActions.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `group mb-0.5 flex items-center gap-3 px-3 py-2 text-sm transition-colors ${
                  isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`
              }
            >
              <span className="flex h-7 w-7 items-center justify-center border border-border bg-background text-primary transition-colors group-hover:border-primary">
                <Icon size={15} />
              </span>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-border p-3">
          <Link to="/profil" className="flex items-center gap-3 p-2 transition-colors hover:bg-muted">
            <Avatar member={user} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {user.category} · {roleLabel[user.role]}
              </p>
            </div>
            <IdCard size={18} className="text-muted-foreground" />
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <DemoBar />

        {/* MASAÜSTÜ üst çubuk */}
        <header className="sticky top-0 z-40 hidden h-16 items-center justify-between border-b border-border bg-background/90 px-8 backdrop-blur-md lg:flex">
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">GBN</span> · {groups.find((g) => g.id === user.group)?.name ?? 'Grup'} Grubu
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/kaydet/ziyaret')}
              className="inline-flex items-center gap-2 bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-accent"
            >
              <Plus size={16} /> Yeni kayıt
            </button>
            <BellButton unread={unread} />
            <Link to="/profil" className="ml-1" aria-label="Profilim">
              <Avatar member={user} size={36} />
            </Link>
          </div>
        </header>

        {/* MOBİL üst çubuk */}
        <header className="sticky top-0 z-40 border-b border-border bg-background/95 pt-safe backdrop-blur-md lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link to="/" className="flex items-center gap-2" aria-label="GBN ana sayfa">
              <img src={base + 'pomegranate.webp'} alt="" className="h-8 w-auto" />
              <span className="font-heading text-xl font-extrabold tracking-tight">GBN</span>
            </Link>
            <div className="flex items-center gap-1">
              {isManager && (
                <Link to="/yonetim" className="relative p-2.5 text-foreground" aria-label="Yönetim">
                  <ShieldCheck size={21} />
                  {pendingApplications > 0 && <Dot />}
                </Link>
              )}
              <BellButton unread={unread} />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-app flex-1 px-4 pb-28 pt-4 lg:max-w-6xl lg:px-8 lg:pb-12 lg:pt-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* ---------------- MOBİL: alt sekme çubuğu ---------------- */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 pb-safe backdrop-blur-md lg:hidden" aria-label="Alt menü">
        <div className="mx-auto grid h-16 max-w-app grid-cols-5">
          <Tab to="/" label="Panom" Icon={Home} end badge={pendingApprovals} />
          <Tab to="/uyeler" label="Üyeler" Icon={Users} />
          <div className="flex items-center justify-center">
            <button
              onClick={() => setActionsOpen(true)}
              className="-mt-6 flex h-14 w-14 items-center justify-center bg-primary text-white shadow-lg shadow-primary/30 transition-transform active:scale-95"
              aria-label="Yeni kayıt"
            >
              <Plus size={26} />
            </button>
          </div>
          <Tab to="/siralama" label="Sıralama" Icon={Trophy} />
          <Tab to="/profil" label="Profil" Icon={IdCard} />
        </div>
      </nav>

      <Sheet open={actionsOpen} onClose={() => setActionsOpen(false)} title="Ne kaydetmek istersin?">
        <div className="grid grid-cols-2 gap-3">
          {quickActions.map(({ to, label, desc, Icon }) => (
            <button
              key={to}
              onClick={() => {
                setActionsOpen(false);
                navigate(to);
              }}
              className="flex flex-col items-start gap-2 border border-border bg-background p-4 text-left transition-colors active:border-primary"
            >
              <span className="flex h-10 w-10 items-center justify-center bg-primary text-white">
                <Icon size={20} />
              </span>
              <span className="font-heading text-sm font-bold">{label}</span>
              <span className="text-xs leading-snug text-muted-foreground">{desc}</span>
            </button>
          ))}
        </div>
        <Link
          to="/aktivite"
          onClick={() => setActionsOpen(false)}
          className="mt-4 flex items-center justify-center gap-2 py-2 text-sm font-semibold text-muted-foreground"
        >
          <History size={16} /> Geçmiş kayıtlarım
        </Link>
      </Sheet>
    </div>
  );
}

function Count({ n }: { n: number }) {
  return <span className="ml-auto min-w-5 bg-primary px-1.5 py-0.5 text-center text-[11px] font-bold text-white">{n}</span>;
}
function Dot() {
  return <span className="absolute right-2 top-2 h-2 w-2 bg-primary ring-2 ring-background" />;
}

function BellButton({ unread }: { unread: number }) {
  return (
    <Link to="/bildirimler" className="relative p-2.5 text-foreground transition-colors hover:text-primary" aria-label={`Bildirimler${unread ? ` (${unread} okunmamış)` : ''}`}>
      <Bell size={21} />
      {unread > 0 && (
        <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center bg-primary px-1 text-[10px] font-bold text-white">
          {unread}
        </span>
      )}
    </Link>
  );
}

function Tab({ to, label, Icon, end, badge }: { to: string; label: string; Icon: LucideIcon; end?: boolean; badge?: number }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${isActive ? 'text-primary' : 'text-muted-foreground'}`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute inset-x-5 top-0 h-0.5 bg-primary" />}
          <span className="relative">
            <Icon size={22} strokeWidth={isActive ? 2.4 : 2} />
            {!!badge && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center bg-primary px-1 text-[10px] font-bold text-white">
                {badge}
              </span>
            )}
          </span>
          {label}
        </>
      )}
    </NavLink>
  );
}
