import type { ComponentType } from 'react';
import HomePage from '@/pages/HomePage';
import AboutPage from '@/pages/AboutPage';
import EventsPage from '@/pages/EventsPage';
import NotFoundPage from '@/pages/NotFoundPage';
import KvkkPage from '@/pages/KvkkPage';
import { routeFromPathname } from '@/lib/paths';

export interface PageRoute {
  key: string;
  path: string;
  Component: ComponentType;
  title: string;
  description: string;
}

const SUFFIX = 'Güç Birliği Networking';

export const pages: PageRoute[] = [
  {
    key: 'home',
    path: '/',
    Component: HomePage,
    title: "GBN — Güç Birliği Networking | Ankara'nın İş Ağı",
    description:
      'Girişimciler ve iş insanları için Ankara merkezli iş ağı. Networkünü aç, daha fazla nitelikli müşteriye ulaş.',
  },
  {
    key: 'about',
    path: '/hakkimizda',
    Component: AboutPage,
    title: `Hakkımızda — ${SUFFIX}`,
    description:
      '34 yıllık networking deneyimiyle kurulan GBN, girişimcileri ve iş insanlarını güvene dayalı bir iş ağında buluşturur. Vizyonumuz, misyonumuz ve değerlerimiz.',
  },
  {
    key: 'events',
    path: '/etkinlikler',
    Component: EventsPage,
    title: `Etkinlikler — ${SUFFIX}`,
    description:
      "GBN aylık networking buluşmaları her ay Cumartesi 08:59 ile 12:00 arası. 2026-2027 buluşma takvimi: tanışma toplantısı, spesifik talepler ve konuk konuşmacı sunumu.",
  },
  {
    key: 'kvkk',
    path: '/kvkk',
    Component: KvkkPage,
    title: `KVKK Aydınlatma Metni — ${SUFFIX}`,
    description: 'GBN Gizlilik ve Kişisel Verileri Koruma Politikası: hangi kişisel verileri hangi amaçlarla işlediğimiz ve KVKK kapsamındaki haklarınız.',
  },
];

export const notFound: PageRoute = {
  key: '404',
  path: '/404',
  Component: NotFoundPage,
  title: `Sayfa bulunamadı — ${SUFFIX}`,
  description: 'Aradığın sayfa bulunamadı.',
};

export function resolvePage(pathname: string): PageRoute {
  const route = routeFromPathname(pathname);
  return pages.find((p) => p.path === route) ?? notFound;
}
