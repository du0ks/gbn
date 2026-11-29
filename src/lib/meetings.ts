import { useEffect, useState } from 'react';
import { meetings } from '@/content';

const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const weekdays = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export interface Meeting {
  id: string;
  date: string; // YYYY-MM-DD
  day: string;
  month: string;
  year: string;
  weekday: string;
  time: string; // "09:00–12:00"
  location: string;
}

export const allMeetings: Meeting[] = meetings.dates.map((date) => {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return {
    id: 'meeting-' + date,
    date,
    day: String(d),
    month: months[m - 1]!,
    year: String(y),
    weekday: weekdays[new Date(y, m - 1, d).getDay()]!,
    time: `${meetings.startTime}–${meetings.endTime}`,
    location: meetings.location,
  };
});

const localToday = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
};

const upcomingFrom = (today: string) => allMeetings.filter((m) => m.date >= today);

/**
 * Bugünden itibaren buluşmalar. Statik HTML build tarihine göre üretilir (hydration uyumu için),
 * tarayıcıda ilk çizimden sonra gerçek tarihe göre güncellenir.
 */
export function useUpcomingMeetings(): Meeting[] {
  const [list, setList] = useState(() => upcomingFrom(__BUILD_DATE__));
  useEffect(() => {
    const now = upcomingFrom(localToday());
    if (now.length !== list.length) setList(now);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return list;
}

/** Takvime ekle (.ics) bağlantısı */
export function icsHref(m: Meeting, title: string, description: string): string {
  const d = m.date.replace(/-/g, '');
  const t = (x: string) => x.replace(':', '') + '00';
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GBN//TR', 'BEGIN:VEVENT',
    `UID:${m.id}@gbntr.com`,
    `DTSTART:${d}T${t(meetings.startTime)}`,
    `DTEND:${d}T${t(meetings.endTime)}`,
    `SUMMARY:${title}`, `LOCATION:${m.location}`, `DESCRIPTION:${description}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
}
