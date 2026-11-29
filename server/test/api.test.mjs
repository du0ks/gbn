/**
 * GBN sunucu uçtan uca testi.
 * Önkoşul: sunucu çalışıyor (./pocketbase serve --http=127.0.0.1:8090) ve superuser mevcut.
 *
 *   node test/api.test.mjs
 *
 * Ortam: PB_URL (varsayılan http://127.0.0.1:8090), PB_SU_EMAIL, PB_SU_PASS
 * Üyelerin akışı uygulamanın gerçek istemcisi (app/src/api/pocketbase.ts) üzerinden çalışır
 * (Node 22.18+/24 TypeScript tip ayıklama ile).
 */
import PocketBase from '../../app/node_modules/pocketbase/dist/pocketbase.es.mjs';
import { createPocketBaseApi } from '../../app/src/api/pocketbase.ts';

const URL = process.env.PB_URL || 'http://127.0.0.1:8090';
const SU_EMAIL = process.env.PB_SU_EMAIL || 'admin@gbn.local';
const SU_PASS = process.env.PB_SU_PASS || 'Test12345!';
const run = Date.now().toString(36);
const PASS = 'Gizli12345';

let pass = 0;
let fail = 0;
const ok = (name, cond, extra = '') => {
  if (cond) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name} ${extra}`);
  }
};
const rejects = async (name, fn, re) => {
  try {
    await fn();
    ok(name, false, '(hata bekleniyordu, başarılı oldu)');
  } catch (e) {
    const msg = e?.message ?? String(e);
    ok(name, re ? re.test(msg) : true, `→ "${msg}"`);
    if (re && re.test(msg)) console.log(`      mesaj: ${msg}`);
  }
};
const istanbul = (offset = 0) => new Date(Date.now() + 3 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);

const su = new PocketBase(URL);
su.autoCancellation(false);
await su.collection('_superusers').authWithPassword(SU_EMAIL, SU_PASS);

const group = (await su.collection('groups').getFullList({ sort: 'created' }))[0];
ok('varsayılan grup migration ile oluşturuldu', !!group && group.name === 'Ankara İnşaat');

const mk = (data) =>
  su.collection('users').create({ password: PASS, passwordConfirm: PASS, emailVisibility: true, group: group.id, status: 'active', ...data });

console.log('\n[kurulum] superuser ile üyeler');
const admin = await mk({ email: `admin.${run}@test.local`, name: 'Test Admin', role: 'admin' });
const pres = await mk({ email: `pres.${run}@test.local`, name: 'Ali Başkan', role: 'president', company: 'Başkan Yapı' });
const memB = await mk({ email: `b.${run}@test.local`, name: 'Burcu Üye', role: 'member', company: 'Burcu Elektrik' });

const notifs = (userId, type) =>
  su.collection('notifications').getFullList({ filter: su.filter('user = {:u} && type = {:t}', { u: userId, t: type }) });

// ---------------------------------------------------------------
console.log('\n[kayıt] public register → pending');
const anon = createPocketBaseApi(URL);
const cEmail = `c.${run}@test.local`;
await anon.register({ name: 'Cem Yeni', email: cEmail, phone: '0555', company: 'Cem Vinç', category: 'Vinç', password: PASS, referredBy: 'Ali Başkan', birthday: '1980-05-05' });
let cRec = await su.collection('users').getFirstListItem(su.filter('email = {:e}', { e: cEmail }));
ok('yeni kayıt status=pending, role=member', cRec.status === 'pending' && cRec.role === 'member');
ok('yeni kayıt varsayılan gruba atandı', cRec.group === group.id);
await rejects('aynı e-posta ile tekrar kayıt reddedilir', () => anon.register({ name: 'X', email: cEmail, phone: '', company: '', category: '', password: PASS }), /kayıtlı bir üye var/);

// saldırı: role/status göndererek kayıt
const raw = new PocketBase(URL);
const evil = await raw.collection('users').create({ email: `evil.${run}@test.local`, password: PASS, passwordConfirm: PASS, role: 'admin', status: 'active', membership_end: '2099-01-01' });
ok('kayıtta gönderilen role/status/membership_end yok sayılır', evil.role === 'member' && evil.status === 'pending' && !evil.membership_end);

const regAdmin = await notifs(admin.id, 'system');
const regPres = await notifs(pres.id, 'system');
ok('yeni başvuru bildirimi admin ve grup başkanına gitti', regAdmin.some((n) => n.body.includes('Cem Yeni')) && regPres.some((n) => n.body.includes('Cem Yeni')));

await rejects('pending üye giriş yapamaz', () => anon.login(cEmail, PASS), /^Başvurunuz henüz onaylanmadı\.$/);
await rejects('yanlış şifre Türkçe hata verir', () => anon.login(memB.email, 'yanlis-sifre'), /E-posta veya şifre hatalı/);

// ---------------------------------------------------------------
console.log('\n[onay] başkan başvuruyu aktif eder');
const presApi = createPocketBaseApi(URL);
const presMe = await presApi.login(pres.email, PASS);
ok('başkan giriş yaptı', presMe.role === 'president');
const presRaw = new PocketBase(URL);
await presRaw.collection('users').authWithPassword(pres.email, PASS);
const pendingSeen = (await presApi.members()).some((m) => m.id === cRec.id && m.status === 'pending');
ok('yönetici bekleyen başvuruyu görür', pendingSeen);
const activated = await presApi.adminUpdateMember(cRec.id, { status: 'active' });
ok('aktif edildi, üyelik tarihleri otomatik doldu', activated.status === 'active' && activated.membershipStart === istanbul(0) && !!activated.membershipEnd);
ok('hoş geldin bildirimi oluştu', (await notifs(cRec.id, 'system')).some((n) => n.title.includes('hoş geldiniz')));
await rejects('başkan birini admin yapamaz', () => presApi.adminUpdateMember(memB.id, { role: 'admin' }), /yalnızca yöneticiler/);

const cApi = createPocketBaseApi(URL);
const cMe = await cApi.login(cEmail, PASS);
ok('onaylanan üye giriş yapabildi', cMe.status === 'active' && cMe.name === 'Cem Yeni');

// ---------------------------------------------------------------
console.log('\n[ziyaret] B → başkan');
const bApi = createPocketBaseApi(URL);
const bMe = await bApi.login(memB.email, PASS);
const bRaw = new PocketBase(URL);
await bRaw.collection('users').authWithPassword(memB.email, PASS);
ok('B giriş yaptı (currentUser)', bApi.currentUser()?.id === bMe.id);
const membersB = await bApi.members();
ok('B üyeleri listeler, bekleyen başvuruları görmez', membersB.length >= 4 && !membersB.some((m) => m.status === 'pending'));
await rejects('kendini ziyaret edemez', () => bApi.createVisit({ host: bMe.id, date: istanbul(0) }), /Kendinizi ziyaret edemezsiniz/);
await rejects('ham API ile de kendini ziyaret edemez', () => bRaw.collection('visits').create({ visitor: bMe.id, host: bMe.id, date: istanbul(0), status: 'pending' }));
const visit = await bApi.createVisit({ host: pres.id, date: istanbul(0), note: 'Şantiye ziyareti' });
ok('ziyaret pending oluştu', visit.status === 'pending' && visit.visitor === bMe.id);
await rejects('aynı gün tekrar ziyaret reddedilir', () => bApi.createVisit({ host: pres.id, date: istanbul(0) }), /aynı gün/);
ok('başkana visit_request bildirimi', (await notifs(pres.id, 'visit_request')).some((n) => n.body.includes('Burcu Üye')));

// saldırı: ziyaretçi kendi ziyaretini onaylar / confirmed oluşturur
await rejects('ziyaretçi kendi ziyaretini onaylayamaz (istemci)', () => bApi.decideVisit(visit.id, 'confirmed'), /yalnızca ağırlayan/);
await rejects('ziyaretçi kendi ziyaretini onaylayamaz (ham API)', () => bRaw.collection('visits').update(visit.id, { status: 'confirmed' }));
const forced = await bRaw.collection('visits').create({ visitor: bMe.id, host: pres.id, date: istanbul(-1), status: 'confirmed' });
ok('confirmed gönderilse de pending kaydedilir', forced.status === 'pending');

const decided = await presApi.decideVisit(visit.id, 'confirmed');
ok('ev sahibi onayladı, decidedAt yazıldı', decided.status === 'confirmed' && !!decided.decidedAt);
await rejects('ikinci karar reddedilir', () => presApi.decideVisit(visit.id, 'rejected'), /zaten yanıtlandı/);
await rejects('ev sahibi ham API ile tarih değiştiremez (karar sonrası)', () => presRaw.collection('visits').update(visit.id, { date: '2020-01-01' }));
const tamper = await presRaw.collection('visits').update(forced.id, { status: 'rejected', date: '2020-01-01', note: 'değişti' });
ok('karar verirken diğer alanlar değiştirilemez', tamper.status === 'rejected' && tamper.date === istanbul(-1) && tamper.note === '');
ok('B\'ye visit_confirmed bildirimi', (await notifs(bMe.id, 'visit_confirmed')).length === 1);
ok('B\'ye visit_rejected bildirimi', (await notifs(bMe.id, 'visit_rejected')).length === 1);

// ---------------------------------------------------------------
console.log('\n[profil] rol/durum koruması');
await rejects('üye kendi rolünü değiştiremez', () => bRaw.collection('users').update(bMe.id, { role: 'admin' }));
await rejects('üye kendi durumunu/üyelik bitişini değiştiremez', () => bRaw.collection('users').update(bMe.id, { membership_end: '2099-12-31' }));
await rejects('üye başka üyenin profilini değiştiremez', () => bRaw.collection('users').update(pres.id, { name: 'Hack' }));
const upd = await bApi.updateProfile({ phone: '0555 111 22 33', bio: 'Elektrik taahhüt' });
ok('üye kendi profil alanlarını günceller', upd.phone === '0555 111 22 33' && bApi.currentUser()?.bio === 'Elektrik taahhüt');
await rejects('üye adminUpdateMember çağıramaz', () => bApi.adminUpdateMember(bMe.id, { role: 'admin' }), /yöneticilere özel/);
const bAfter = await su.collection('users').getOne(bMe.id);
ok('B\'nin rolü hâlâ member', bAfter.role === 'member');

// ---------------------------------------------------------------
console.log('\n[yönlendirme] B → başkan');
const ref = await bApi.createReferral({ to: pres.id, clientName: 'Etimesgut Konut', description: 'Müteahhit arıyor', estimatedAmount: 1500000 });
ok('yönlendirme sent oluştu', ref.status === 'sent' && ref.from === bMe.id && ref.estimatedAmount === 1500000);
await rejects('kendine yönlendirme yapılamaz', () => bApi.createReferral({ to: bMe.id, clientName: 'x', description: 'y' }), /Kendinize/);
await rejects('başkası adına yönlendirme oluşturulamaz', () => bRaw.collection('referrals').create({ from_user: pres.id, to_user: cMe.id, client_name: 'x', description: 'y', status: 'sent', date: istanbul(0) }));
ok('başkana referral_received bildirimi', (await notifs(pres.id, 'referral_received')).some((n) => n.body.includes('Etimesgut Konut')));
await rejects('gönderen durumu güncelleyemez', () => bApi.updateReferral(ref.id, { status: 'won', closedAmount: 1 }), /yalnızca alan üye/);
const acc = await presApi.updateReferral(ref.id, { status: 'accepted' });
ok('alan üye teyit etti', acc.status === 'accepted');
const won = await presApi.updateReferral(ref.id, { status: 'won', closedAmount: 1250000 });
ok('alan üye işi kapattı, tutar kaydedildi', won.status === 'won' && won.closedAmount === 1250000);
const refN = await notifs(bMe.id, 'referral_update');
ok('B\'ye 2 referral_update bildirimi', refN.length === 2 && refN.some((n) => n.body.includes('işe dönüştü')));

// ---------------------------------------------------------------
console.log('\n[misafir / stratejik]');
const g = await bApi.createGuest({ name: 'Misafir Kişi', eventDate: istanbul(10) });
ok('misafir oluşturuldu (attended=false)', g.inviter === bMe.id && g.attended === false);
await rejects('başka üye misafir katılımını işaretleyemez', () => cApi.setGuestAttended(g.id, true), /Yetkiniz yok/);
ok('yönetici katılımı işaretler', (await presApi.setGuestAttended(g.id, true)).attended === true);
const sv = await cApi.createStrategicVisit({ title: 'ATO ziyareti', place: 'ATO', date: istanbul(20), participants: [bMe.id] });
ok('stratejik ziyaret planned', sv.status === 'planned' && sv.organizer === cMe.id);
await rejects('katılımcı stratejik ziyaret durumunu değiştiremez', () => bApi.setStrategicStatus(sv.id, 'done'), /Yetkiniz yok/);
ok('organizatör tamamladı', (await cApi.setStrategicStatus(sv.id, 'done')).status === 'done');

// ---------------------------------------------------------------
console.log('\n[bildirimler]');
const bN = await bApi.notifications();
ok('B yalnızca kendi bildirimlerini görür', bN.length > 0 && bN.every((n) => n.user === bMe.id));
const othersVisible = await bRaw.collection('notifications').getFullList({ filter: su.filter('user = {:u}', { u: pres.id }) });
ok('B başkasının bildirimini listeleyemez', othersVisible.length === 0);
await rejects('üye bildirim oluşturamaz', () => bRaw.collection('notifications').create({ user: bMe.id, type: 'system', title: 'x' }));
await rejects('üye bildirim başlığını değiştiremez', () => bRaw.collection('notifications').update(bN[0].id, { title: 'x' }));
await bApi.markNotificationsRead();
ok('tümünü okundu işaretle', (await bApi.notifications()).every((n) => n.read));

// ---------------------------------------------------------------
console.log('\n[günlük görev] üyelik bitişi 30/60 gün + doğum günü');
const testDay = istanbul(0);
const plusDays = (n) => {
  const d = new Date(testDay + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
await su.collection('users').update(bMe.id, { membership_end: plusDays(30) });
await su.collection('users').update(cMe.id, { membership_end: plusDays(60) });
await su.collection('users').update(pres.id, { birthday: '1975-' + testDay.slice(5) });
const daily = await su.send('/api/gbn/daily?date=' + testDay, { method: 'POST' });
ok('günlük görev çalıştı', daily.membershipWarnings >= 2 && daily.birthdays >= 1, JSON.stringify(daily));
ok('B\'ye üyelik uyarısı (1 ay)', (await notifs(bMe.id, 'membership')).some((n) => n.body.includes('1 ay')));
ok('C\'ye üyelik uyarısı (2 ay)', (await notifs(cMe.id, 'membership')).some((n) => n.body.includes('2 ay')));
ok('admin\'e üyelik bildirimleri', (await notifs(admin.id, 'membership')).length >= 2);
ok('başkana üyelik bildirimleri', (await notifs(pres.id, 'membership')).length >= 2);
ok('grup üyelerine doğum günü bildirimi', (await notifs(bMe.id, 'birthday')).some((n) => n.link.includes(pres.id)));
ok('doğum günü sahibine kendi bildirimi gitmez', (await notifs(pres.id, 'birthday')).every((n) => !n.link.includes(pres.id)));

// pasif üye
await su.collection('users').update(cMe.id, { status: 'passive' });
await rejects('pasif üye giriş yapamaz', () => createPocketBaseApi(URL).login(cEmail, PASS), /pasif/);

console.log(`\nSonuç: ${pass} başarılı, ${fail} başarısız`);
process.exit(fail ? 1 : 0);
