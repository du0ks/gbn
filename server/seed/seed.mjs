/**
 * Yerel test için örnek veri. Tüm kişiler kurgusaldır.
 *
 *   ./pocketbase superuser upsert admin@gbn.local 'Test12345!'
 *   ./pocketbase serve --http=127.0.0.1:8090      # ayrı terminalde
 *   node seed/seed.mjs
 *
 * Ortam: PB_URL, PB_SU_EMAIL, PB_SU_PASS, SEED_PASSWORD (üyelerin şifresi, varsayılan "Gbn12345!")
 * Tekrar çalıştırılabilir: aynı e-postalı üyeler atlanır.
 */
import PocketBase from '../../app/node_modules/pocketbase/dist/pocketbase.es.mjs';

const URL = process.env.PB_URL || 'http://127.0.0.1:8090';
const SU_EMAIL = process.env.PB_SU_EMAIL || 'admin@gbn.local';
const SU_PASS = process.env.PB_SU_PASS || 'Test12345!';
const PASS = process.env.SEED_PASSWORD || 'Gbn12345!';

const pb = new PocketBase(URL);
pb.autoCancellation(false);
await pb.collection('_superusers').authWithPassword(SU_EMAIL, SU_PASS);

const ymd = (d) => d.toISOString().slice(0, 10);
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};

let group = (await pb.collection('groups').getFullList({ filter: 'name = "Ankara İnşaat"' }))[0];
if (!group) group = await pb.collection('groups').create({ name: 'Ankara İnşaat', city: 'Ankara' });

const people = [
  // email, ad, kategori, firma, rol, durum, bitiş (gün sonra)
  ['murat@ornek.com', 'Murat Kaya', 'Müteahhit', 'Kaya Yapı İnşaat', 'president', 'active', 200],
  ['deniz@ornek.com', 'Deniz Polat', 'Mali Müşavirlik', 'Polat SMMM', 'admin', 'active', 300],
  ['selin@ornek.com', 'Selin Aydın', 'Mimarlık', 'Aydın Mimarlık Atölyesi', 'member', 'active', 30],
  ['hakan@ornek.com', 'Hakan Öztürk', 'Elektrik Tesisatı', 'Öztürk Elektrik Taahhüt', 'member', 'active', 60],
  ['zeynep@ornek.com', 'Zeynep Arslan', 'İç Mimarlık', 'Arslan İç Mekân Tasarım', 'member', 'active', 150],
  ['ahmet@ornek.com', 'Ahmet Yalçın', 'Vinç & İş Makinesi', 'Yalçın Vinç Kiralama', 'member', 'pending', null],
];

const ids = {};
for (const [email, name, category, company, role, status, endIn] of people) {
  const existing = await pb.collection('users').getFullList({ filter: pb.filter('email = {:e}', { e: email }) });
  if (existing.length) {
    ids[email] = existing[0].id;
    console.log('var:', email);
    continue;
  }
  const rec = await pb.collection('users').create({
    email,
    emailVisibility: true,
    verified: true,
    password: PASS,
    passwordConfirm: PASS,
    name,
    category,
    company,
    phone: '0555 000 00 00',
    group: group.id,
    role,
    status,
    birthday: name === 'Hakan Öztürk' ? '1979-' + ymd(new Date()).slice(5) : '1980-06-15',
    membership_start: status === 'active' ? ymd(addDays(-100)) : '',
    membership_end: endIn != null ? ymd(addDays(endIn)) : '',
  });
  ids[email] = rec.id;
  console.log('oluşturuldu:', email, role, status);
}

// Etkinlik takvimi migration ile gelir: pb_migrations/1764400200_gbn_events_2027.js

console.log(`\nTamam. Üye şifresi: ${PASS}  (ör. murat@ornek.com = grup başkanı, deniz@ornek.com = admin)`);
