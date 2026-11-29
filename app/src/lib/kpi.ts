import type { Guest, Member, Referral, StrategicVisit, Visit } from '@/api/types';
import { complianceThresholds, points, targets } from '@/config/rules';

export interface Dataset {
  members: Member[];
  visits: Visit[];
  referrals: Referral[];
  guests: Guest[];
  strategic: StrategicVisit[];
}

export type Period = { kind: 'month'; year: number; month: number } | { kind: 'year'; year: number } | { kind: 'all' };

export function currentMonth(d = new Date()): Period {
  return { kind: 'month', year: d.getFullYear(), month: d.getMonth() + 1 };
}
export function currentYear(d = new Date()): Period {
  return { kind: 'year', year: d.getFullYear() };
}

export function inPeriod(date: string, p: Period): boolean {
  if (p.kind === 'all') return true;
  const y = Number(date.slice(0, 4));
  if (y !== p.year) return false;
  if (p.kind === 'year') return true;
  return Number(date.slice(5, 7)) === p.month;
}

/** Yönlendirme alan tarafından teyit edildiyse hedefe sayılır. */
export const referralCounts = (r: Referral) => r.status !== 'sent';

export interface MemberKpi {
  memberId: string;
  visitsMade: number; // onaylı, ziyaret eden olarak
  visitsHosted: number; // onaylı, ağırlayan olarak
  referralsGiven: number; // teyitli
  referralsReceived: number;
  referralsPending: number; // henüz teyit edilmemiş, gönderilen
  referralAmountGiven: number; // yönlendirdiği işlerin kapanan tutarı
  referralAmountReceived: number;
  guestsInvited: number;
  guestsAttended: number;
  strategicOrganized: number; // tamamlanan
  strategicPlanned: number;
  points: number;
}

export function memberKpi(data: Dataset, memberId: string, period: Period): MemberKpi {
  const k: MemberKpi = {
    memberId,
    visitsMade: 0,
    visitsHosted: 0,
    referralsGiven: 0,
    referralsReceived: 0,
    referralsPending: 0,
    referralAmountGiven: 0,
    referralAmountReceived: 0,
    guestsInvited: 0,
    guestsAttended: 0,
    strategicOrganized: 0,
    strategicPlanned: 0,
    points: 0,
  };

  for (const v of data.visits) {
    if (v.status !== 'confirmed' || !inPeriod(v.date, period)) continue;
    if (v.visitor === memberId) {
      k.visitsMade++;
      k.points += points.visitConfirmed;
    }
    if (v.host === memberId) {
      k.visitsHosted++;
      k.points += points.visitConfirmed;
    }
  }

  for (const r of data.referrals) {
    if (!inPeriod(r.date, period)) continue;
    if (r.from === memberId) {
      if (referralCounts(r)) {
        k.referralsGiven++;
        k.points += points.referralAccepted;
      } else k.referralsPending++;
      if (r.status === 'won') {
        k.points += points.referralWon;
        k.referralAmountGiven += r.closedAmount ?? 0;
      }
    }
    if (r.to === memberId && referralCounts(r)) {
      k.referralsReceived++;
      if (r.status === 'won') k.referralAmountReceived += r.closedAmount ?? 0;
    }
  }

  for (const g of data.guests) {
    if (g.inviter !== memberId || !inPeriod(g.eventDate, period)) continue;
    k.guestsInvited++;
    k.points += points.guestInvited;
    if (g.attended) {
      k.guestsAttended++;
      k.points += points.guestAttended;
    }
  }

  for (const s of data.strategic) {
    if (!inPeriod(s.date, period)) continue;
    if (s.organizer === memberId) {
      if (s.status === 'done') {
        k.strategicOrganized++;
        k.points += points.strategicDone;
      } else if (s.status === 'planned') k.strategicPlanned++;
    } else if (s.status === 'done' && s.participants.includes(memberId)) {
      k.points += points.strategicParticipant;
    }
  }

  return k;
}

export type Compliance = 'good' | 'warn' | 'bad';

export interface MonthlyCompliance {
  visits: { done: number; target: number };
  referrals: { done: number; target: number };
  strategic: { done: number; target: number }; // yıl bazında
  ratio: number; // 0..1
  level: Compliance;
}

/** Bir üyenin ay hedeflerine (ve yıllık stratejik ziyaret hedefine) uyumu */
export function monthlyCompliance(data: Dataset, memberId: string, year: number, month: number): MonthlyCompliance {
  const m = memberKpi(data, memberId, { kind: 'month', year, month });
  const y = memberKpi(data, memberId, { kind: 'year', year });
  const visits = { done: m.visitsMade, target: targets.visitsPerMonth };
  const referrals = { done: m.referralsGiven, target: targets.referralsPerMonth };
  const strategic = { done: y.strategicOrganized, target: targets.strategicPerYear };
  // Yıllık hedef ay içinde ceza sebebi değil; aylık oranı ziyaret + yönlendirme belirler.
  const ratio =
    (Math.min(visits.done / visits.target, 1) + Math.min(referrals.done / referrals.target, 1)) / 2;
  const level: Compliance =
    ratio >= complianceThresholds.good ? 'good' : ratio >= complianceThresholds.warn ? 'warn' : 'bad';
  return { visits, referrals, strategic, ratio, level };
}

export function leaderboard(data: Dataset, period: Period) {
  return data.members
    .filter((m) => m.status === 'active')
    .map((m) => ({ member: m, kpi: memberKpi(data, m.id, period) }))
    .sort((a, b) => b.kpi.points - a.kpi.points || a.member.name.localeCompare(b.member.name, 'tr'));
}

export function groupTotals(data: Dataset, period: Period) {
  const visits = data.visits.filter((v) => v.status === 'confirmed' && inPeriod(v.date, period)).length;
  const refs = data.referrals.filter((r) => referralCounts(r) && inPeriod(r.date, period));
  const amount = refs.reduce((s, r) => s + (r.status === 'won' ? r.closedAmount ?? 0 : 0), 0);
  const guests = data.guests.filter((g) => inPeriod(g.eventDate, period)).length;
  const strategic = data.strategic.filter((s) => s.status === 'done' && inPeriod(s.date, period)).length;
  return { visits, referrals: refs.length, amount, guests, strategic };
}
