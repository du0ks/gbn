import type { GbnEvent } from '@/api/types';

/**
 * Aylık networking buluşmaları (yönetimin açıkladığı takvim). Hepsi Cumartesi, tam 08:59'da başlar, 12:00'de biter.
 * Mekân: Greenpark Çukurambar (farklı olanlar meetingLocations'ta). Demo modu bu listeyi kullanır; sunucu tarafında aynı liste
 * server/pb_migrations/1764400200_gbn_events_2027.js ile eklenir.
 */
export const meetingDates = [
  '2026-12-12', '2027-01-16', '2027-02-06', '2027-03-20', '2027-04-03', '2027-05-08', '2027-06-12',
  '2027-07-10', '2027-08-21', '2027-09-11', '2027-10-23', '2027-11-27', '2027-12-18',
];

export const defaultLocation = 'Greenpark Çukurambar';
/** Farklı mekânda yapılacak buluşmalar (tarih → mekân) */
export const meetingLocations: Record<string, string> = {};

export const meetingProgram = [
  { title: 'Tanışma toplantısı', description: 'Katılımcılar kendini ve işini kısaca tanıtır.' },
  { title: 'Spesifik talepler', description: 'Herkes aradığı kontağı, ürünü veya iş ortağını net bir talep olarak paylaşır.' },
  { title: 'Konuk konuşmacı sunumu', description: 'Buluşma, alanında deneyimli bir konuşmacının sunumuyla sona erer.' },
];

export const meetingEvents: GbnEvent[] = meetingDates.map((date) => ({
  id: 'evt-' + date,
  title: 'GBN Aylık Networking Buluşması',
  date,
  startTime: '08:59',
  endTime: '12:00',
  location: meetingLocations[date] ?? defaultLocation,
  description: 'Buluşma tanışma toplantısıyla başlar, spesifik taleplerle devam eder ve konuk konuşmacı sunumuyla sona erer.',
  program: meetingProgram,
}));
