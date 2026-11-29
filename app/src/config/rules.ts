/**
 * GBN üyelik kuralları ve puanlama. Hedefler veya puanlar değişirse yalnızca bu dosya düzenlenir.
 *
 * Kaynak (yönetim notları):
 *  - Her üye ayda 3 grup üyesini yerinde ziyaret edecek.
 *  - Her üye ayda 3 grup üyesine iş yönlendirmesi yapacak.
 *  - Her üye yılda 1 sefer "Stratejik Ziyaret" organize edecek.
 *  - KPI: iş yönlendirme tutarları, misafir sayısı.
 *  - Üyelik bitiminden 2 ve 1 ay önce üyeye ve yöneticilere bilgilendirme e-postası.
 */
export const targets = {
  visitsPerMonth: 3,
  referralsPerMonth: 3,
  strategicPerYear: 1,
  /** Resmi hedef yok; panoda yalnızca bilgi olarak gösterilir. 0 = hedef yok. */
  guestsPerMonth: 0,
} as const;

export const points = {
  /** Onaylanan ziyaret: ziyaret eden ve ağırlayan, ikisi de alır */
  visitConfirmed: 10,
  /** Yönlendirmeyi alan üye "aldım" dediğinde yönlendiren alır */
  referralAccepted: 15,
  /** Yönlendirme işe dönüştüğünde yönlendirene ek puan */
  referralWon: 25,
  /** Davet edilen misafir toplantıya katıldığında */
  guestAttended: 10,
  /** Misafir daveti kaydı (katılım beklenmeden) */
  guestInvited: 2,
  /** Stratejik ziyaret tamamlandığında organizatöre */
  strategicDone: 50,
  /** Stratejik ziyarete katılan her üyeye */
  strategicParticipant: 10,
} as const;

/** Üyelik bitişinden kaç gün önce uyarı verilir (e-posta sunucu tarafında da aynı değerler). */
export const membershipWarningDays = [60, 30] as const;

/** Uyum durumu: ay içinde hedeflerin yüzde kaçı tutturuldu */
export const complianceThresholds = {
  good: 1, // tüm hedefler tamam
  warn: 0.5, // yarısı ve üstü
} as const;
