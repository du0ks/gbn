import { lazy, Suspense, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { useApp } from '@/lib/store';
import AppShell from '@/components/AppShell';
import { Spinner } from '@/components/ui';
import { ForgotPasswordPage, LoginPage, RegisterPage } from '@/pages/AuthPages';
import DashboardPage from '@/pages/DashboardPage';

const MembersPage = lazy(() => import('@/pages/MembersPage'));
const RecordPage = lazy(() => import('@/pages/RecordPage'));
const ActivityPage = lazy(() => import('@/pages/ActivityPage'));
const LeaderboardPage = lazy(() => import('@/pages/LeaderboardPage'));
const EventsPage = lazy(() => import('@/pages/EventsPage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const NotificationsPage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.NotificationsPage })));

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6">
      <img src={import.meta.env.BASE_URL + 'pomegranate.webp'} alt="" className="h-20 w-auto animate-pulse" />
      <Spinner className="text-primary" />
    </div>
  );
}

function Private({ children }: { children: ReactNode }) {
  const { user } = useApp();
  if (!user) return <Navigate to="/giris" replace />;
  return (
    <AppShell>
      <Suspense fallback={<div className="flex justify-center py-20"><Spinner className="text-primary" /></div>}>{children}</Suspense>
    </AppShell>
  );
}

function Public({ children }: { children: ReactNode }) {
  const { user } = useApp();
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const { ready } = useApp();
  if (!ready) return <Splash />;
  return (
    <HashRouter>
      <Routes>
        <Route path="/giris" element={<Public><LoginPage /></Public>} />
        <Route path="/kayit" element={<Public><RegisterPage /></Public>} />
        <Route path="/sifremi-unuttum" element={<Public><ForgotPasswordPage /></Public>} />
        <Route path="/" element={<Private><DashboardPage /></Private>} />
        <Route path="/uyeler" element={<Private><MembersPage /></Private>} />
        <Route path="/uyeler/:id" element={<Private><MembersPage /></Private>} />
        <Route path="/kaydet/:type" element={<Private><RecordPage /></Private>} />
        <Route path="/aktivite" element={<Private><ActivityPage /></Private>} />
        <Route path="/siralama" element={<Private><LeaderboardPage /></Private>} />
        <Route path="/etkinlikler" element={<Private><EventsPage /></Private>} />
        <Route path="/bildirimler" element={<Private><NotificationsPage /></Private>} />
        <Route path="/profil" element={<Private><ProfilePage /></Private>} />
        <Route path="/yonetim" element={<Private><AdminPage /></Private>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
