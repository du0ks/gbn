import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Api, AppNotification, GbnEvent, Group, Member } from '@/api/types';
import { createApi } from '@/api';
import type { Dataset } from './kpi';

interface AppState {
  api: Api;
  user: Member | null;
  data: Dataset;
  groups: Group[];
  events: GbnEvent[];
  notifications: AppNotification[];
  ready: boolean;
  refresh: () => Promise<void>;
  setUser: (m: Member | null) => void;
  memberById: (id: string) => Member | undefined;
  isManager: boolean;
  toast: (msg: string, kind?: 'ok' | 'error') => void;
}

const Ctx = createContext<AppState | null>(null);

const empty: Dataset = { members: [], visits: [], referrals: [], guests: [], strategic: [] };

export function AppProvider({ children, onToast }: { children: ReactNode; onToast: (m: string, k?: 'ok' | 'error') => void }) {
  const [api, setApi] = useState<Api | null>(null);
  const [user, setUser] = useState<Member | null>(null);
  const [data, setData] = useState<Dataset>(empty);
  const [groups, setGroups] = useState<Group[]>([]);
  const [events, setEvents] = useState<GbnEvent[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [ready, setReady] = useState(false);
  const loading = useRef(false);
  const again = useRef(false);

  useEffect(() => {
    createApi().then(setApi).catch((e) => onToast(String(e?.message ?? e), 'error'));
  }, [onToast]);

  const refresh = useCallback(async () => {
    if (!api) return;
    // aynı anda tek yükleme; arada gelen istekleri birleştir
    if (loading.current) {
      again.current = true;
      return;
    }
    loading.current = true;
    try {
      const u = api.currentUser();
      setUser(u);
      if (u) {
        const [members, visits, referrals, guests, strategic, gs, evs, ns] = await Promise.all([
          api.members(),
          api.visits(),
          api.referrals(),
          api.guests(),
          api.strategicVisits(),
          api.groups(),
          api.events(),
          api.notifications(),
        ]);
        setData({ members, visits, referrals, guests, strategic });
        setGroups(gs);
        setEvents(evs);
        setNotifications(ns);
      }
    } catch (e) {
      onToast((e as Error).message || 'Veriler yüklenemedi.', 'error');
    } finally {
      loading.current = false;
      setReady(true);
      if (again.current) {
        again.current = false;
        void refresh();
      }
    }
  }, [api, onToast]);

  useEffect(() => {
    if (!api) return;
    void refresh();
    return api.subscribe(() => void refresh());
  }, [api, refresh]);

  const memberMap = useMemo(() => new Map(data.members.map((m) => [m.id, m])), [data.members]);

  const value = useMemo<AppState | null>(
    () =>
      api && {
        api,
        user,
        data,
        groups,
        events,
        notifications,
        ready,
        refresh,
        setUser,
        memberById: (id: string) => memberMap.get(id),
        isManager: user?.role === 'admin' || user?.role === 'president',
        toast: onToast,
      },
    [api, user, data, groups, events, notifications, ready, refresh, memberMap, onToast],
  );

  if (!value) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp AppProvider dışında kullanıldı');
  return c;
}

/** Bir API çağrısını yükleniyor/hata durumu ve toast ile sarmalar */
export function useAction() {
  const { toast, refresh } = useApp();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async <T,>(fn: () => Promise<T>, okMsg?: string): Promise<T | undefined> => {
      setBusy(true);
      try {
        const r = await fn();
        if (okMsg) toast(okMsg);
        await refresh();
        return r;
      } catch (e) {
        toast((e as Error).message || 'Bir hata oluştu.', 'error');
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [toast, refresh],
  );
  return { busy, run };
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}

export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');
