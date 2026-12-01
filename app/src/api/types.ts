/**
 * GBN uygulamasının veri modeli. Demo veri kaynağı ve PocketBase aynı tipleri kullanır.
 * PocketBase koleksiyonları: users, groups, visits, referrals, guests, strategic_visits, events, notifications
 */

export type Role = 'member' | 'president' | 'admin';
export type MemberStatus = 'pending' | 'active' | 'passive';

export interface Group {
  id: string;
  name: string; // "Ankara İnşaat"
  city: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  category: string; // meslek / sektör: "Müteahhit", "Elektrik Tesisatı"...
  title?: string;
  bio?: string;
  website?: string;
  address?: string;
  avatar?: string; // tam URL
  group: string; // Group.id
  role: Role;
  status: MemberStatus;
  birthday?: string; // YYYY-MM-DD
  membershipStart?: string; // YYYY-MM-DD
  membershipEnd?: string; // YYYY-MM-DD
  referredBy?: string; // başvuruda referans olan üye adı
  created: string; // ISO
}

/** Üye, başka bir üyeyi yerinde ziyaret eder; ev sahibi onaylarsa ikisine de puan gelir. */
export type VisitStatus = 'pending' | 'confirmed' | 'rejected';
export interface Visit {
  id: string;
  visitor: string; // Member.id — "ziyarete geldim" diyen
  host: string; // Member.id — onaylayan
  date: string; // YYYY-MM-DD
  note?: string;
  status: VisitStatus;
  created: string;
  decidedAt?: string;
}

/** İş yönlendirme. Alan üye "aldım" diyerek teyit eder, iş kapanınca tutarı girer. */
export type ReferralStatus = 'sent' | 'accepted' | 'won' | 'lost';
export interface Referral {
  id: string;
  from: string;
  to: string;
  clientName: string;
  clientPhone?: string;
  description: string;
  estimatedAmount?: number; // TL
  closedAmount?: number; // TL — iş kapandığında alan üye girer (KPI: iş yönlendirme tutarı)
  status: ReferralStatus;
  date: string;
  created: string;
}

/** Toplantıya davet edilen misafir. Katılımı yönetici veya davet eden işaretler. */
export interface Guest {
  id: string;
  inviter: string;
  name: string;
  company?: string;
  category?: string;
  phone?: string;
  email?: string;
  eventDate: string; // YYYY-MM-DD
  attended: boolean;
  created: string;
}

/** Yılda bir kez organize edilen stratejik ziyaret (grup olarak bir firmaya/kuruma ziyaret). */
export type StrategicStatus = 'planned' | 'done' | 'cancelled';
export interface StrategicVisit {
  id: string;
  organizer: string;
  title: string;
  place: string;
  date: string;
  description?: string;
  participants: string[];
  status: StrategicStatus;
  created: string;
}

export interface GbnEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // "08:59"
  endTime?: string; // "12:00"
  location: string;
  description: string;
  program?: { title: string; description: string }[];
}

export type NotificationType =
  | 'visit_request'
  | 'visit_confirmed'
  | 'visit_rejected'
  | 'referral_received'
  | 'referral_update'
  | 'birthday'
  | 'membership'
  | 'system';

export interface AppNotification {
  id: string;
  user: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
  read: boolean;
  created: string;
}

export interface NewVisit {
  host: string;
  date: string;
  note?: string;
}
export interface NewReferral {
  to: string;
  clientName: string;
  clientPhone?: string;
  description: string;
  estimatedAmount?: number;
}
export interface NewGuest {
  name: string;
  company?: string;
  category?: string;
  phone?: string;
  email?: string;
  eventDate: string;
}
export interface NewStrategicVisit {
  title: string;
  place: string;
  date: string;
  description?: string;
  participants: string[];
}

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
  company: string;
  category: string;
  password: string;
  referredBy?: string;
  birthday?: string;
}

export type ProfileUpdate = Partial<
  Pick<Member, 'name' | 'phone' | 'company' | 'category' | 'title' | 'bio' | 'website' | 'address' | 'birthday'>
>;

export type AdminMemberUpdate = Partial<
  Pick<Member, 'role' | 'status' | 'membershipStart' | 'membershipEnd' | 'group' | 'category'>
>;

/** Uygulamanın kullandığı tüm veri işlemleri. */
export interface Api {
  readonly mode: 'demo' | 'live';

  // oturum
  currentUser(): Member | null;
  login(email: string, password: string): Promise<Member>;
  register(input: RegisterInput): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  logout(): void;
  /** Yalnızca demo: başka bir üyenin gözünden bak */
  switchUser?(id: string): Promise<Member>;
  resetDemo?(): void;

  // okuma
  groups(): Promise<Group[]>;
  members(): Promise<Member[]>;
  member(id: string): Promise<Member>;
  visits(): Promise<Visit[]>;
  referrals(): Promise<Referral[]>;
  guests(): Promise<Guest[]>;
  strategicVisits(): Promise<StrategicVisit[]>;
  events(): Promise<GbnEvent[]>;
  notifications(): Promise<AppNotification[]>;

  // yazma
  createVisit(input: NewVisit): Promise<Visit>;
  decideVisit(id: string, decision: 'confirmed' | 'rejected'): Promise<Visit>;
  createReferral(input: NewReferral): Promise<Referral>;
  updateReferral(id: string, patch: Pick<Referral, 'status'> & { closedAmount?: number }): Promise<Referral>;
  createGuest(input: NewGuest): Promise<Guest>;
  setGuestAttended(id: string, attended: boolean): Promise<Guest>;
  createStrategicVisit(input: NewStrategicVisit): Promise<StrategicVisit>;
  setStrategicStatus(id: string, status: StrategicStatus): Promise<StrategicVisit>;
  updateProfile(patch: ProfileUpdate): Promise<Member>;
  adminUpdateMember(id: string, patch: AdminMemberUpdate): Promise<Member>;
  markNotificationsRead(ids?: string[]): Promise<void>;

  /** Veri değiştiğinde (başka kullanıcıdan gelen dahil) haber ver. Abonelikten çıkış fonksiyonu döner. */
  subscribe(cb: () => void): () => void;
}
