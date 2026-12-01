/**
 * Demo veri kaynağı: sunucu olmadan, tarayıcıda (localStorage) çalışır.
 * Giriş sistemi açılana kadar uygulama bu modda gezilir. Tüm kişiler ve firmalar kurgusaldır.
 */
import type {
  AdminMemberUpdate,
  Api,
  AppNotification,
  GbnEvent,
  Group,
  Guest,
  Member,
  NewGuest,
  NewReferral,
  NewStrategicVisit,
  NewVisit,
  ProfileUpdate,
  Referral,
  RegisterInput,
  StrategicStatus,
  StrategicVisit,
  Visit,
} from './types';
import { today } from '@/lib/format';
import { meetingEvents } from '@/config/events';

const KEY = 'gbn-demo-v2';
const USER_KEY = 'gbn-demo-user';

interface DB {
  seededAt: string;
  groups: Group[];
  members: Member[];
  visits: Visit[];
  referrals: Referral[];
  guests: Guest[];
  strategic: StrategicVisit[];
  events: GbnEvent[];
  notifications: AppNotification[];
}

// ---------- seed ----------

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const people: [string, string, string, string][] = [
  // ad, kategori, firma, unvan
  ['Murat Kaya', 'Müteahhit', 'Kaya Yapı İnşaat', 'Genel Müdür'],
  ['Selin Aydın', 'Mimarlık', 'Aydın Mimarlık Atölyesi', 'Kurucu Mimar'],
  ['Emre Demirtaş', 'Statik Proje', 'Demirtaş Mühendislik', 'İnşaat Yüksek Mühendisi'],
  ['Hakan Öztürk', 'Elektrik Tesisatı', 'Öztürk Elektrik Taahhüt', 'Elektrik Mühendisi'],
  ['Burak Şahin', 'Mekanik Tesisat', 'Şahin Isı Sıhhi Tesisat', 'Makine Mühendisi'],
  ['Zeynep Arslan', 'İç Mimarlık', 'Arslan İç Mekân Tasarım', 'İç Mimar'],
  ['Kemal Yıldız', 'Hazır Beton', 'Yıldız Beton A.Ş.', 'Satış Müdürü'],
  ['Ayşe Çelik', 'Gayrimenkul Danışmanlığı', 'Çelik Gayrimenkul', 'Broker'],
  ['Onur Koç', 'Alüminyum & PVC Doğrama', 'Koç Doğrama Sistemleri', 'Firma Sahibi'],
  ['Elif Kurt', 'İnşaat Hukuku', 'Kurt Hukuk Bürosu', 'Avukat'],
  ['Serkan Aksoy', 'Asansör', 'Aksoy Asansör', 'Teknik Müdür'],
  ['Deniz Polat', 'Mali Müşavirlik', 'Polat SMMM', 'Mali Müşavir'],
  ['Cem Erdoğan', 'Yalıtım', 'Erdoğan Yalıtım Sistemleri', 'Firma Sahibi'],
  ['Gül Bayram', 'Peyzaj', 'Bayram Peyzaj Mimarlık', 'Peyzaj Mimarı'],
  ['Tolga Güneş', 'Seramik & Vitrifiye', 'Güneş Yapı Market', 'Mağaza Sahibi'],
  ['Mehmet Uçar', 'Zemin Etüdü', 'Uçar Jeoteknik', 'Jeoloji Mühendisi'],
  ['Nur Tekin', 'Sigorta', 'Tekin Sigorta Aracılık', 'Acente Sahibi'],
  ['Barış Kılıç', 'İnşaat Demiri', 'Kılıç Demir Çelik', 'Bölge Müdürü'],
];

const slug = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z]+/g, '.');

function addDays(base: Date, n: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}

function seed(): DB {
  const r = rng(20261129);
  const now = new Date();
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)]!;
  const iso = (d: Date) => d.toISOString();
  let id = 0;
  const nid = (p: string) => `${p}${(++id).toString(36).padStart(4, '0')}`;

  const group: Group = { id: 'grp-ankara-insaat', name: 'Ankara İnşaat', city: 'Ankara' };

  const members: Member[] = people.map(([name, category, company, title], i) => {
    // doğum günleri: birkaçı bu haftaya denk gelsin
    const bday =
      i === 3 ? addDays(now, 0) : i === 7 ? addDays(now, 2) : i === 12 ? addDays(now, 5) : addDays(now, Math.floor(r() * 360) + 8);
    const birthYear = 1968 + Math.floor(r() * 25);
    const start = addDays(now, -Math.floor(r() * 300) - 40);
    // birkaç üyenin üyeliği yakında bitiyor
    const end = i === 5 ? addDays(now, 26) : i === 10 ? addDays(now, 55) : addDays(start, 365);
    return {
      id: `mem-${String(i + 1).padStart(2, '0')}`,
      name,
      email: `${slug(name.split(' ')[0]!)}@${slug(company.split(' ')[0]!)}.ornek.com`.replace(/\.\./g, '.'),
      phone: `0555 0${String(10 + i).padStart(2, '0')} ${String(10 + ((i * 7) % 89)).padStart(2, '0')} ${String(20 + ((i * 13) % 79)).padStart(2, '0')}`,
      company,
      category,
      title,
      bio: `${company} olarak Ankara ve çevresinde ${category.toLocaleLowerCase('tr')} alanında hizmet veriyoruz. Grup üyelerine öncelikli fiyat ve hızlı dönüş sağlıyoruz.`,
      website: `https://${slug(company.split(' ')[0]!)}.ornek.com`,
      address: pick(['Çankaya', 'Yenimahalle', 'Etimesgut', 'Keçiören', 'Gölbaşı', 'Ostim', 'İvedik OSB']) + ' / Ankara',
      group: group.id,
      role: i === 0 ? 'president' : i === 11 ? 'admin' : 'member',
      status: 'active',
      birthday: `${birthYear}-${String(bday.getMonth() + 1).padStart(2, '0')}-${String(bday.getDate()).padStart(2, '0')}`,
      membershipStart: today(start),
      membershipEnd: today(end),
      created: iso(start),
    };
  });
  members.push({
    id: 'mem-19',
    name: 'Ahmet Yalçın',
    email: 'ahmet@yalcinvinc.ornek.com',
    phone: '0555 029 44 18',
    company: 'Yalçın Vinç Kiralama',
    category: 'Vinç & İş Makinesi',
    title: 'Firma Sahibi',
    group: group.id,
    role: 'member',
    status: 'pending',
    referredBy: 'Kemal Yıldız',
    created: iso(addDays(now, -2)),
  });

  const active = members.filter((m) => m.status === 'active');
  const visits: Visit[] = [];
  const referrals: Referral[] = [];
  const guests: Guest[] = [];

  const clients = ['Atakent Konutları', 'Bilkent Ofis Projesi', 'Çayyolu Villa', 'Eryaman Site Yönetimi', 'Gölbaşı Fabrika', 'Ostim Depo', 'Ümitköy Rezidans', 'Batıkent AVM Tadilat', 'Sincan Okul İnşaatı', 'Kızılay Ofis Katı', 'İncek Müstakil Ev', 'Polatlı Lojistik Deposu'];
  const notes = ['Şantiyede tanıştık, sunum yaptı.', 'Ofisini gezdim, çalışma süreçlerini konuştuk.', 'Yeni projesi hakkında bilgi aldım.', 'Showroom ziyareti.', 'Kahve eşliğinde iş birliği görüşmesi.'];

  // son 5 ay için ziyaret ve yönlendirme üret
  for (let back = 4; back >= 0; back--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const fullDays = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();
    const daysInMonth = back === 0 ? now.getDate() : fullDays;
    const share = daysInMonth / fullDays; // içinde bulunulan ayın geçen kısmı
    for (const m of active) {
      const diligence = m.id === 'mem-01' ? 1.05 : 0.35 + (((m.id.charCodeAt(5) * 7) % 10) / 10) * 0.75; // üyeye özgü çalışkanlık
      const nVisits = Math.floor(share * diligence * (1.6 + r() * 3));
      for (let k = 0; k < nVisits; k++) {
        let host = pick(active);
        while (host.id === m.id) host = pick(active);
        const date = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1 + Math.floor(r() * daysInMonth));
        visits.push({
          id: nid('vis'),
          visitor: m.id,
          host: host.id,
          date: today(date),
          note: pick(notes),
          status: r() < 0.93 ? 'confirmed' : 'rejected',
          created: iso(date),
          decidedAt: iso(addDays(date, 1)),
        });
      }
      const nRefs = Math.floor(share * diligence * (1.6 + r() * 3));
      for (let k = 0; k < nRefs; k++) {
        let to = pick(active);
        while (to.id === m.id) to = pick(active);
        const date = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1 + Math.floor(r() * daysInMonth));
        const est = Math.round((20 + r() * 980) / 5) * 5 * 1000;
        const roll = r();
        const recent = now.getTime() - date.getTime() < 4 * 86400000;
        const status: Referral['status'] = recent && roll < 0.5 ? 'sent' : roll < 0.55 ? 'accepted' : roll < 0.85 ? 'won' : 'lost';
        referrals.push({
          id: nid('ref'),
          from: m.id,
          to: to.id,
          clientName: pick(clients),
          clientPhone: '0555 ' + Math.floor(100 + r() * 899) + ' ' + Math.floor(10 + r() * 89) + ' ' + Math.floor(10 + r() * 89),
          description: `${to.category} ihtiyacı var, ${m.name.split(' ')[0]} Bey/Hanım üzerinden yönlendirildi.`,
          estimatedAmount: est,
          closedAmount: status === 'won' ? Math.round(est * (0.7 + r() * 0.5)) : undefined,
          status,
          date: today(date),
          created: iso(date),
        });
      }
    }
    // her ay birkaç misafir
    const guestNames = ['Okan Er', 'Seda Yılmaz', 'Hüseyin Kara', 'Merve Doğan', 'Can Özkan', 'İrem Aslan', 'Volkan Tuna', 'Pınar Sezer'];
    const guestCats = ['Vinç Kiralama', 'Güvenlik Sistemleri', 'Boya', 'Mobilya', 'Kurumsal Bankacılık', 'İSG Danışmanlığı', 'Jeneratör', 'Cephe Sistemleri'];
    const eventDay = new Date(monthStart.getFullYear(), monthStart.getMonth(), 21);
    for (let k = 0; k < 3 + Math.floor(r() * 3); k++) {
      const gi = Math.floor(r() * guestNames.length);
      guests.push({
        id: nid('gst'),
        inviter: pick(active).id,
        name: guestNames[gi]!,
        company: guestNames[gi]!.split(' ')[1] + ' ' + guestCats[gi],
        category: guestCats[gi],
        phone: '0555 ' + Math.floor(100 + r() * 899) + ' ' + Math.floor(10 + r() * 89) + ' ' + Math.floor(10 + r() * 89),
        eventDate: today(eventDay),
        attended: eventDay < now ? r() < 0.75 : false,
        created: iso(addDays(eventDay, -10)),
      });
    }
  }

  // demo kullanıcısına bekleyen onay ve yönlendirme
  const me = members[0]!;
  visits.push(
    { id: nid('vis'), visitor: 'mem-05', host: me.id, date: today(addDays(now, -1)), note: 'Şantiyenizi gezdim, mekanik tesisat ihtiyaçlarını konuştuk.', status: 'pending', created: iso(addDays(now, -1)) },
    { id: nid('vis'), visitor: 'mem-09', host: me.id, date: today(now), note: 'Ofisinize uğradım, doğrama numunelerini bıraktım.', status: 'pending', created: iso(now) },
    { id: nid('vis'), visitor: me.id, host: 'mem-02', date: today(addDays(now, -2)), note: 'Atölyede yeni konut projesini konuştuk.', status: 'pending', created: iso(addDays(now, -2)) },
  );
  referrals.push({
    id: nid('ref'),
    from: 'mem-08',
    to: me.id,
    clientName: 'Etimesgut 24 Daireli Konut',
    clientPhone: '0555 412 33 90',
    description: 'Arsa sahibi kat karşılığı müteahhit arıyor. Toplantı ayarlanabilir.',
    estimatedAmount: 18_500_000,
    status: 'sent',
    date: today(addDays(now, -1)),
    created: iso(addDays(now, -1)),
  });

  const strategic: StrategicVisit[] = [
    {
      id: nid('str'),
      organizer: 'mem-02',
      title: 'Ankara Ticaret Odası İnşaat Meclisi ziyareti',
      place: 'ATO, Söğütözü',
      date: today(addDays(now, -70)),
      description: 'Meclis başkanıyla grup tanıtımı ve kamu projeleri hakkında bilgi alışverişi.',
      participants: ['mem-01', 'mem-03', 'mem-04', 'mem-07', 'mem-10'],
      status: 'done',
      created: iso(addDays(now, -90)),
    },
    {
      id: nid('str'),
      organizer: 'mem-07',
      title: 'Hazır beton santrali teknik gezisi',
      place: 'Yıldız Beton Sincan Tesisi',
      date: today(addDays(now, -35)),
      description: 'Üretim süreci ve kalite kontrol laboratuvarı gezisi.',
      participants: ['mem-01', 'mem-03', 'mem-13', 'mem-18'],
      status: 'done',
      created: iso(addDays(now, -50)),
    },
    {
      id: nid('str'),
      organizer: 'mem-01',
      title: 'Büyükşehir Belediyesi İmar Daire Başkanlığı ziyareti',
      place: 'Ankara Büyükşehir Belediyesi',
      date: today(addDays(now, 12)),
      description: 'Yeni imar yönetmeliği değişiklikleri üzerine bilgilendirme.',
      participants: ['mem-02', 'mem-03', 'mem-10', 'mem-16'],
      status: 'planned',
      created: iso(addDays(now, -5)),
    },
  ];

  const events: GbnEvent[] = meetingEvents;

  const notifications: AppNotification[] = [
    { id: nid('ntf'), user: me.id, type: 'visit_request', title: 'Ziyaret onayı bekliyor', body: 'Onur Koç sizi ziyaret ettiğini bildirdi.', link: '/', read: false, created: iso(now) },
    { id: nid('ntf'), user: me.id, type: 'referral_received', title: 'Yeni iş yönlendirmesi', body: 'Ayşe Çelik size "Etimesgut 24 Daireli Konut" işini yönlendirdi.', link: '/aktivite', read: false, created: iso(addDays(now, -1)) },
    { id: nid('ntf'), user: me.id, type: 'birthday', title: 'Bugün doğum günü', body: 'Hakan Öztürk bugün doğum gününü kutluyor. Bir tebrik mesajı gönderin.', link: '/uyeler/mem-04', read: false, created: iso(now) },
    { id: nid('ntf'), user: me.id, type: 'membership', title: 'Üyelik süresi yaklaşıyor', body: 'Zeynep Arslan\'ın üyeliği 1 ay içinde sona eriyor.', link: '/yonetim', read: true, created: iso(addDays(now, -4)) },
    { id: nid('ntf'), user: me.id, type: 'system', title: 'GBN uygulamasına hoş geldiniz', body: 'Ziyaretlerinizi, iş yönlendirmelerinizi ve misafirlerinizi buradan takip edebilirsiniz.', read: true, created: iso(addDays(now, -6)) },
  ];

  return { seededAt: iso(now), groups: [group], members, visits, referrals, guests, strategic, events, notifications };
}

// ---------- api ----------

const sleep = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const uid = (p: string) => p + Math.random().toString(36).slice(2, 10);

export function createDemoApi(): Api {
  let db: DB;
  try {
    const raw = localStorage.getItem(KEY);
    db = raw ? (JSON.parse(raw) as DB) : seed();
  } catch {
    db = seed();
  }
  let userId: string | null = localStorage.getItem(USER_KEY);
  const listeners = new Set<() => void>();

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      /* depolama dolu veya kapalı: oturum boyunca bellekte kalır */
    }
    listeners.forEach((l) => l());
  };
  save();

  const me = () => {
    const u = db.members.find((m) => m.id === userId);
    if (!u) throw new Error('Oturum açık değil.');
    return u;
  };
  const memberName = (id: string) => db.members.find((m) => m.id === id)?.name ?? 'Bir üye';
  const notify = (user: string, n: Omit<AppNotification, 'id' | 'user' | 'read' | 'created'>) =>
    db.notifications.unshift({ ...n, id: uid('ntf'), user, read: false, created: new Date().toISOString() });
  const find = <T extends { id: string }>(arr: T[], id: string) => {
    const x = arr.find((a) => a.id === id);
    if (!x) throw new Error('Kayıt bulunamadı.');
    return x;
  };
  const isManager = (m: Member) => m.role === 'admin' || m.role === 'president';

  return {
    mode: 'demo',

    currentUser: () => db.members.find((m) => m.id === userId) ?? null,

    async login() {
      await sleep(300);
      userId = 'mem-01';
      localStorage.setItem(USER_KEY, userId);
      save();
      return me();
    },
    async register(input: RegisterInput) {
      await sleep(300);
      if (db.members.some((m) => m.email.toLowerCase() === input.email.toLowerCase()))
        throw new Error('Bu e-posta ile kayıtlı bir üye var.');
    },
    async requestPasswordReset() {
      await sleep(300);
    },
    logout() {
      userId = null;
      localStorage.removeItem(USER_KEY);
      save();
    },
    async switchUser(id) {
      userId = find(db.members, id).id;
      localStorage.setItem(USER_KEY, userId);
      save();
      return me();
    },
    resetDemo() {
      db = seed();
      save();
    },

    groups: async () => db.groups,
    members: async () => db.members,
    member: async (id) => find(db.members, id),
    visits: async () => db.visits,
    referrals: async () => db.referrals,
    guests: async () => db.guests,
    strategicVisits: async () => db.strategic,
    events: async () => meetingEvents, // takvim her zaman config'ten (eski localStorage verisi eskimesin)
    notifications: async () => db.notifications.filter((n) => n.user === userId),

    async createVisit(input: NewVisit) {
      await sleep();
      const u = me();
      if (input.host === u.id) throw new Error('Kendinizi ziyaret edemezsiniz.');
      if (db.visits.some((v) => v.visitor === u.id && v.host === input.host && v.date === input.date && v.status !== 'rejected'))
        throw new Error('Bu üye için aynı gün zaten bir ziyaret bildirdiniz.');
      const v: Visit = { id: uid('vis'), visitor: u.id, host: input.host, date: input.date, note: input.note, status: 'pending', created: new Date().toISOString() };
      db.visits.push(v);
      notify(input.host, { type: 'visit_request', title: 'Ziyaret onayı bekliyor', body: `${u.name} sizi ziyaret ettiğini bildirdi.`, link: '/' });
      save();
      return v;
    },
    async decideVisit(id, decision) {
      await sleep();
      const v = find(db.visits, id);
      if (v.host !== me().id) throw new Error('Bu ziyareti yalnızca ağırlayan üye onaylayabilir.');
      if (v.status !== 'pending') throw new Error('Bu ziyaret zaten yanıtlandı.');
      v.status = decision;
      v.decidedAt = new Date().toISOString();
      notify(v.visitor, decision === 'confirmed'
        ? { type: 'visit_confirmed', title: 'Ziyaretiniz onaylandı', body: `${memberName(v.host)} ziyaretinizi onayladı. İkinize de puan eklendi.`, link: '/aktivite' }
        : { type: 'visit_rejected', title: 'Ziyaret onaylanmadı', body: `${memberName(v.host)} ziyaret bildiriminizi onaylamadı.`, link: '/aktivite' });
      save();
      return v;
    },
    async createReferral(input: NewReferral) {
      await sleep();
      const u = me();
      if (input.to === u.id) throw new Error('Kendinize yönlendirme yapamazsınız.');
      const r: Referral = { id: uid('ref'), from: u.id, ...input, status: 'sent', date: today(), created: new Date().toISOString() };
      db.referrals.push(r);
      notify(input.to, { type: 'referral_received', title: 'Yeni iş yönlendirmesi', body: `${u.name} size "${input.clientName}" işini yönlendirdi.`, link: '/aktivite' });
      save();
      return r;
    },
    async updateReferral(id, patch) {
      await sleep();
      const r = find(db.referrals, id);
      if (r.to !== me().id) throw new Error('Bu yönlendirmeyi yalnızca alan üye güncelleyebilir.');
      r.status = patch.status;
      if (patch.status === 'won') r.closedAmount = patch.closedAmount;
      const label = { sent: 'gönderildi', accepted: 'teyit edildi', won: 'işe dönüştü', lost: 'olumsuz sonuçlandı' }[patch.status];
      notify(r.from, { type: 'referral_update', title: 'Yönlendirme güncellendi', body: `"${r.clientName}" yönlendirmeniz ${label}.`, link: '/aktivite' });
      save();
      return r;
    },
    async createGuest(input: NewGuest) {
      await sleep();
      const g: Guest = { id: uid('gst'), inviter: me().id, ...input, attended: false, created: new Date().toISOString() };
      db.guests.push(g);
      save();
      return g;
    },
    async setGuestAttended(id, attended) {
      await sleep();
      const g = find(db.guests, id);
      const u = me();
      if (g.inviter !== u.id && !isManager(u)) throw new Error('Yetkiniz yok.');
      g.attended = attended;
      save();
      return g;
    },
    async createStrategicVisit(input: NewStrategicVisit) {
      await sleep();
      const s: StrategicVisit = { id: uid('str'), organizer: me().id, ...input, status: 'planned', created: new Date().toISOString() };
      db.strategic.push(s);
      save();
      return s;
    },
    async setStrategicStatus(id, status: StrategicStatus) {
      await sleep();
      const s = find(db.strategic, id);
      const u = me();
      if (s.organizer !== u.id && !isManager(u)) throw new Error('Yetkiniz yok.');
      s.status = status;
      save();
      return s;
    },
    async updateProfile(patch: ProfileUpdate) {
      await sleep();
      Object.assign(me(), patch);
      save();
      return me();
    },
    async adminUpdateMember(id, patch: AdminMemberUpdate) {
      await sleep();
      if (!isManager(me())) throw new Error('Bu işlem yöneticilere özeldir.');
      const m = find(db.members, id);
      Object.assign(m, patch);
      save();
      return m;
    },
    async markNotificationsRead(ids) {
      db.notifications.forEach((n) => {
        if (n.user === userId && (!ids || ids.includes(n.id))) n.read = true;
      });
      save();
    },
    subscribe(cb) {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY && e.newValue) {
          db = JSON.parse(e.newValue);
          cb();
        }
      };
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener('storage', onStorage);
      };
    },
  };
}
