/**
 * Canlı veri kaynağı: PocketBase (server/ klasörü). Şema: server/pb_migrations.
 * DB alanları snake_case, uygulama tipleri camelCase; eşleme bu dosyadadır.
 */
import PocketBase, { ClientResponseError, type RecordModel, type UnsubscribeFunc } from 'pocketbase';
import type {
  AdminMemberUpdate,
  Api,
  AppNotification,
  GbnEvent,
  Group,
  Guest,
  Member,
  MemberStatus,
  NewGuest,
  NewReferral,
  NewStrategicVisit,
  NewVisit,
  NotificationType,
  ProfileUpdate,
  Referral,
  ReferralStatus,
  RegisterInput,
  Role,
  StrategicStatus,
  StrategicVisit,
  Visit,
  VisitStatus,
} from './types';

// ---------- yardımcılar ----------

/** PocketBase tarih biçimi "2026-11-29 10:00:00.000Z" → ISO */
const iso = (s: unknown): string => (typeof s === 'string' && s ? s.replace(' ', 'T') : '');
const opt = (s: unknown): string | undefined => (typeof s === 'string' && s !== '' ? s : undefined);
const optNum = (n: unknown): number | undefined => (typeof n === 'number' && n > 0 ? n : undefined);
const isManager = (m: Member | null) => !!m && (m.role === 'admin' || m.role === 'president');

const KNOWN: Record<string, string> = {
  'Failed to authenticate.': 'E-posta veya şifre hatalı.',
  "The requested resource wasn't found.": 'Kayıt bulunamadı veya bu işlem için yetkiniz yok.',
  'The request requires valid record authorization token.': 'Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.',
  'The authorized record is not allowed to perform this action.': 'Bu işlem için yetkiniz yok.',
  'Only superusers can perform this action.': 'Bu işlem için yetkiniz yok.',
};

const FIELD_LABELS: Record<string, string> = {
  email: 'E-posta',
  password: 'Şifre',
  passwordConfirm: 'Şifre tekrarı',
  name: 'Ad soyad',
  phone: 'Telefon',
  company: 'Firma',
  category: 'Meslek',
  birthday: 'Doğum tarihi',
  date: 'Tarih',
  host: 'Ziyaret edilen üye',
  to_user: 'Yönlendirilen üye',
  client_name: 'Müşteri adı',
  description: 'Açıklama',
  event_date: 'Toplantı tarihi',
  title: 'Başlık',
  place: 'Yer',
  website: 'Web sitesi',
};

function fieldMessage(field: string, code: string, fallback: string): string {
  const label = FIELD_LABELS[field] ?? field;
  if (field === 'email' && code === 'validation_not_unique') return 'Bu e-posta ile kayıtlı bir üye var.';
  if (field === 'email' && code === 'validation_is_email') return 'Geçerli bir e-posta adresi girin.';
  if (field === 'password' && code === 'validation_length_out_of_range') return 'Şifre en az 8 karakter olmalı.';
  if (field === 'passwordConfirm' && code === 'validation_values_mismatch') return 'Şifreler eşleşmiyor.';
  if (code === 'validation_required') return `${label} alanı zorunludur.`;
  if (code === 'validation_invalid_format') return `${label} biçimi geçersiz.`;
  if (code === 'validation_length_out_of_range' || code === 'validation_max_text_constraint') return `${label} çok uzun veya çok kısa.`;
  if (code === 'validation_not_unique') return `${label} zaten kullanılıyor.`;
  return `${label}: ${fallback}`;
}

/** PocketBase hatalarını kullanıcı dostu Türkçe mesaja çevirir. */
function friendly(err: unknown): Error {
  if (err instanceof ClientResponseError) {
    if (err.isAbort) return new Error('İstek iptal edildi.');
    if (err.status === 0) return new Error('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.');
    const resp = (err.response ?? {}) as { message?: string; data?: Record<string, { code?: string; message?: string }> };
    const data = resp.data ?? {};
    // sunucu hook'larının Türkçe mesajı
    if (data.gbn) return new Error(resp.message || data.gbn.message || err.message);
    const fields = Object.entries(data);
    if (fields.length) {
      const [field, e] = fields[0]!;
      return new Error(fieldMessage(field, e?.code ?? '', e?.message ?? ''));
    }
    const msg = resp.message ?? err.message;
    if (msg && KNOWN[msg]) return new Error(KNOWN[msg]);
    if (err.status === 401) return new Error('Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.');
    if (err.status === 403) return new Error('Bu işlem için yetkiniz yok.');
    if (err.status === 404) return new Error('Kayıt bulunamadı veya bu işlem için yetkiniz yok.');
    if (err.status === 429) return new Error('Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.');
    if (err.status >= 500) return new Error('Sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.');
    return new Error('İşlem tamamlanamadı. Lütfen bilgileri kontrol edip tekrar deneyin.');
  }
  if (err instanceof Error) return err;
  return new Error('Beklenmeyen bir hata oluştu.');
}

async function wrap<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e) {
    throw friendly(e);
  }
}

// ---------- eşleme ----------

export function createPocketBaseApi(url: string): Api {
  const pb = new PocketBase(url);
  pb.autoCancellation(false); // aynı listeyi aynı anda isteyen bileşenler birbirini iptal etmesin

  const toMember = (r: RecordModel): Member => ({
    id: r.id,
    name: r.name ?? '',
    email: r.email ?? '',
    phone: r.phone ?? '',
    company: r.company ?? '',
    category: r.category ?? '',
    title: opt(r.title),
    bio: opt(r.bio),
    website: opt(r.website),
    address: opt(r.address),
    avatar: r.avatar ? pb.files.getURL(r, r.avatar as string, { thumb: '200x200' }) : undefined,
    group: r.group ?? '',
    role: ((r.role as Role) || 'member') as Role,
    status: ((r.status as MemberStatus) || 'pending') as MemberStatus,
    birthday: opt(r.birthday),
    membershipStart: opt(r.membership_start),
    membershipEnd: opt(r.membership_end),
    referredBy: opt(r.referred_by),
    created: iso(r.created),
  });
  const toGroup = (r: RecordModel): Group => ({ id: r.id, name: r.name ?? '', city: r.city ?? '' });
  const toVisit = (r: RecordModel): Visit => ({
    id: r.id,
    visitor: r.visitor,
    host: r.host,
    date: r.date,
    note: opt(r.note),
    status: r.status as VisitStatus,
    created: iso(r.created),
    decidedAt: opt(iso(r.decided_at)),
  });
  const toReferral = (r: RecordModel): Referral => ({
    id: r.id,
    from: r.from_user,
    to: r.to_user,
    clientName: r.client_name ?? '',
    clientPhone: opt(r.client_phone),
    description: r.description ?? '',
    estimatedAmount: optNum(r.estimated_amount),
    closedAmount: optNum(r.closed_amount),
    status: r.status as ReferralStatus,
    date: r.date,
    created: iso(r.created),
  });
  const toGuest = (r: RecordModel): Guest => ({
    id: r.id,
    inviter: r.inviter,
    name: r.name ?? '',
    company: opt(r.company),
    category: opt(r.category),
    phone: opt(r.phone),
    email: opt(r.email),
    eventDate: r.event_date,
    attended: !!r.attended,
    created: iso(r.created),
  });
  const toStrategic = (r: RecordModel): StrategicVisit => ({
    id: r.id,
    organizer: r.organizer,
    title: r.title ?? '',
    place: r.place ?? '',
    date: r.date,
    description: opt(r.description),
    participants: Array.isArray(r.participants) ? (r.participants as string[]) : [],
    status: r.status as StrategicStatus,
    created: iso(r.created),
  });
  const toEvent = (r: RecordModel): GbnEvent => ({
    id: r.id,
    title: r.title ?? '',
    date: (r.date ?? '').slice(0, 10),
    startTime: r.start_time || undefined,
    endTime: r.end_time || undefined,
    location: r.location ?? '',
    description: r.description ?? '',
    program: Array.isArray(r.program) && r.program.length ? (r.program as GbnEvent['program']) : undefined,
  });
  const toNotification = (r: RecordModel): AppNotification => ({
    id: r.id,
    user: r.user,
    type: r.type as NotificationType,
    title: r.title ?? '',
    body: r.body ?? '',
    link: opt(r.link),
    read: !!r.read,
    created: iso(r.created),
  });

  const col = (name: string) => pb.collection(name);
  const me = (): Member => {
    const u = currentUser();
    if (!u) throw new Error('Oturum açık değil.');
    return u;
  };
  function currentUser(): Member | null {
    const r = pb.authStore.record;
    if (!pb.authStore.isValid || !r || r.collectionName !== 'users') return null;
    return toMember(r);
  }

  // açılışta oturumu tazele (rol/durum değişmiş olabilir); başarısızsa oturumu kapat
  if (pb.authStore.isValid && pb.authStore.record?.collectionName === 'users') {
    col('users')
      .authRefresh()
      .catch((e: unknown) => {
        if (e instanceof ClientResponseError && e.status !== 0) pb.authStore.clear();
      });
  }

  const statusGuard = (m: Member) => {
    if (m.status === 'pending') return 'Başvurunuz henüz onaylanmadı.';
    if (m.status === 'passive') return 'Üyeliğiniz pasif durumda. Lütfen grup yönetimiyle iletişime geçin.';
    return null;
  };

  return {
    mode: 'live',

    currentUser,

    async login(email, password) {
      const res = await wrap(col('users').authWithPassword(email.trim(), password));
      const m = toMember(res.record);
      const blocked = statusGuard(m);
      if (blocked) {
        pb.authStore.clear();
        throw new Error(blocked);
      }
      return m;
    },

    async register(input: RegisterInput) {
      const email = input.email.trim();
      await wrap(
        col('users').create({
          email,
          emailVisibility: true,
          password: input.password,
          passwordConfirm: input.password,
          name: input.name.trim(),
          phone: input.phone.trim(),
          company: input.company.trim(),
          category: input.category.trim(),
          referred_by: input.referredBy?.trim() ?? '',
          birthday: input.birthday ?? '',
        }),
      );
      try {
        await col('users').requestVerification(email);
      } catch {
        /* mail sistemi henüz bağlı değilse sessizce geç */
      }
    },

    async requestPasswordReset(email) {
      await wrap(col('users').requestPasswordReset(email.trim()));
    },

    logout() {
      pb.authStore.clear();
    },

    // ---------- okuma ----------
    groups: async () => (await wrap(col('groups').getFullList({ sort: 'name' }))).map(toGroup),
    members: async () => (await wrap(col('users').getFullList({ sort: 'name' }))).map(toMember),
    member: async (id) => toMember(await wrap(col('users').getOne(id))),
    visits: async () => (await wrap(col('visits').getFullList({ sort: '-date,-created' }))).map(toVisit),
    referrals: async () => (await wrap(col('referrals').getFullList({ sort: '-date,-created' }))).map(toReferral),
    guests: async () => (await wrap(col('guests').getFullList({ sort: '-event_date,-created' }))).map(toGuest),
    strategicVisits: async () => (await wrap(col('strategic_visits').getFullList({ sort: '-date' }))).map(toStrategic),
    events: async () => (await wrap(col('events').getFullList({ sort: 'date' }))).map(toEvent),
    notifications: async () => {
      const u = currentUser();
      if (!u) return [];
      return (await wrap(col('notifications').getFullList({ sort: '-created', filter: pb.filter('user = {:u}', { u: u.id }) }))).map(
        toNotification,
      );
    },

    // ---------- yazma ----------
    async createVisit(input: NewVisit) {
      const u = me();
      if (input.host === u.id) throw new Error('Kendinizi ziyaret edemezsiniz.');
      const r = await wrap(
        col('visits').create({ visitor: u.id, host: input.host, date: input.date, note: input.note ?? '', status: 'pending' }),
      );
      return toVisit(r);
    },

    async decideVisit(id, decision) {
      const u = me();
      const v = toVisit(await wrap(col('visits').getOne(id)));
      if (v.host !== u.id) throw new Error('Bu ziyareti yalnızca ağırlayan üye onaylayabilir.');
      if (v.status !== 'pending') throw new Error('Bu ziyaret zaten yanıtlandı.');
      return toVisit(await wrap(col('visits').update(id, { status: decision })));
    },

    async createReferral(input: NewReferral) {
      const u = me();
      if (input.to === u.id) throw new Error('Kendinize yönlendirme yapamazsınız.');
      const r = await wrap(
        col('referrals').create({
          from_user: u.id,
          to_user: input.to,
          client_name: input.clientName,
          client_phone: input.clientPhone ?? '',
          description: input.description,
          estimated_amount: input.estimatedAmount ?? 0,
          status: 'sent',
        }),
      );
      return toReferral(r);
    },

    async updateReferral(id, patch) {
      const u = me();
      const cur = toReferral(await wrap(col('referrals').getOne(id)));
      if (cur.to !== u.id) throw new Error('Bu yönlendirmeyi yalnızca alan üye güncelleyebilir.');
      const body: Record<string, unknown> = { status: patch.status };
      if (patch.status === 'won') body.closed_amount = patch.closedAmount ?? 0;
      return toReferral(await wrap(col('referrals').update(id, body)));
    },

    async createGuest(input: NewGuest) {
      const u = me();
      const r = await wrap(
        col('guests').create({
          inviter: u.id,
          name: input.name,
          company: input.company ?? '',
          category: input.category ?? '',
          phone: input.phone ?? '',
          email: input.email ?? '',
          event_date: input.eventDate,
          attended: false,
        }),
      );
      return toGuest(r);
    },

    async setGuestAttended(id, attended) {
      const u = me();
      const g = toGuest(await wrap(col('guests').getOne(id)));
      if (g.inviter !== u.id && !isManager(u)) throw new Error('Yetkiniz yok.');
      return toGuest(await wrap(col('guests').update(id, { attended })));
    },

    async createStrategicVisit(input: NewStrategicVisit) {
      const u = me();
      const r = await wrap(
        col('strategic_visits').create({
          organizer: u.id,
          title: input.title,
          place: input.place,
          date: input.date,
          description: input.description ?? '',
          participants: input.participants,
          status: 'planned',
        }),
      );
      return toStrategic(r);
    },

    async setStrategicStatus(id, status: StrategicStatus) {
      const u = me();
      const s = toStrategic(await wrap(col('strategic_visits').getOne(id)));
      if (s.organizer !== u.id && !isManager(u)) throw new Error('Yetkiniz yok.');
      return toStrategic(await wrap(col('strategic_visits').update(id, { status })));
    },

    async updateProfile(patch: ProfileUpdate) {
      const u = me();
      const allowed: (keyof ProfileUpdate)[] = ['name', 'phone', 'company', 'category', 'title', 'bio', 'website', 'address', 'birthday'];
      const body: Record<string, unknown> = {};
      for (const k of allowed) if (k in patch) body[k] = patch[k] ?? '';
      // SDK, oturumdaki kullanıcı güncellenince authStore kaydını da günceller
      return toMember(await wrap(col('users').update(u.id, body)));
    },

    async adminUpdateMember(id, patch: AdminMemberUpdate) {
      if (!isManager(me())) throw new Error('Bu işlem yöneticilere özeldir.');
      const body: Record<string, unknown> = {};
      if (patch.role !== undefined) body.role = patch.role;
      if (patch.status !== undefined) body.status = patch.status;
      if (patch.group !== undefined) body.group = patch.group;
      if (patch.category !== undefined) body.category = patch.category;
      if (patch.membershipStart !== undefined) body.membership_start = patch.membershipStart ?? '';
      if (patch.membershipEnd !== undefined) body.membership_end = patch.membershipEnd ?? '';
      return toMember(await wrap(col('users').update(id, body)));
    },

    async markNotificationsRead(ids) {
      const u = currentUser();
      if (!u) return;
      let targets = ids;
      if (!targets) {
        const unread = await wrap(
          col('notifications').getFullList({ fields: 'id', filter: pb.filter('user = {:u} && read = false', { u: u.id }) }),
        );
        targets = unread.map((r) => r.id);
      }
      await wrap(Promise.all(targets.map((id) => col('notifications').update(id, { read: true }))));
    },

    subscribe(cb) {
      const names = ['visits', 'referrals', 'notifications', 'guests', 'strategic_visits', 'users', 'events'];
      let unsubs: UnsubscribeFunc[] = [];
      let closed = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      // aynı anda gelen olayları tek bir yenilemeye indir
      const fire = () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => !closed && cb(), 150);
      };

      const stop = () => {
        const list = unsubs;
        unsubs = [];
        list.forEach((u) => u().catch(() => {}));
      };
      const start = async () => {
        stop();
        if (!pb.authStore.isValid) return;
        for (const name of names) {
          try {
            const u = await col(name).subscribe('*', (e) => {
              // yönetici rol/durumumu değiştirdiyse oturumdaki kaydı tazele
              if (name === 'users' && e.record.id === pb.authStore.record?.id && e.action === 'update') {
                pb.authStore.save(pb.authStore.token, e.record);
              }
              fire();
            });
            if (closed) u().catch(() => {});
            else unsubs.push(u);
          } catch {
            /* realtime bağlantısı kurulamadı; uygulama yine de çalışır */
          }
        }
      };

      void start();
      let lastToken = pb.authStore.token;
      const offAuth = pb.authStore.onChange((token) => {
        if (token === lastToken) return;
        lastToken = token;
        void start();
        fire();
      });

      return () => {
        closed = true;
        if (timer) clearTimeout(timer);
        offAuth();
        stop();
      };
    },
  };
}
