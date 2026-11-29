# GBN Üye Uygulaması (PWA)

Toplantıya gelen GBN üyelerinin kullandığı uygulama. Üyeler ziyaretlerini, iş yönlendirmelerini, misafirlerini ve stratejik
ziyaretlerini kaydeder. Yönetim de KPI'leri buradan takip eder. Tasarım gbntr.com ile aynı renk ve yazı sistemini kullanır.
Masaüstünde yan menülü, tablolu bir panel açılır; mobilde alt sekmeli, kart temelli bir arayüz açılır.

**Deneme yayını:** https://exportapp2024.github.io/gbn-app/ (demo modu, kurgusal veriler)

## Özellikler

| Özellik | Nerede |
| --- | --- |
| Giriş, üyelik başvurusu, şifremi unuttum. **Şimdilik pasif**: form çalışır ama "çok yakında" mesajı verir. | `src/pages/AuthPages.tsx` |
| **Ziyarete geldim** akışı: üye bildirir, ev sahibi "Onayla" der, ikisine de puan gelir. | Üye profili, Panom → "Onayını bekliyor" |
| İş yönlendirme: alan üye "Aldım" der, iş kapanınca tutarı girer (KPI: iş yönlendirme tutarları). | `/kaydet/yonlendirme`, Aktivitem |
| Misafir daveti ve katılım işaretleme | `/kaydet/misafir` |
| Stratejik ziyaret: yılda 1, katılımcılar seçilir | `/kaydet/stratejik` |
| Aylık hedef halkaları (3 ziyaret, 3 yönlendirme, yılda 1 stratejik), puan ve sıralama | Panom, Sıralama |
| Dijital kartvizit (ad, kategori, telefon, e-posta), ara / WhatsApp / rehbere kaydet, QR kartvizit | Üyeler, Profil |
| Doğum günleri ve WhatsApp ile kutlama | Panom |
| **Yönetim**: aylık KPI raporu ve uyum durumu ("Hedefte / Takipte / Riskli"), üst üste 3 ay hedef altı uyarısı, CSV çıktısı, başvuru onayı, üyelik bitişleri (60 / 30 gün), +1 yıl uzatma, üyelikten çıkarma | `/yonetim` (yalnızca admin ve grup başkanı) |
| Bildirimler, ana ekrana ekleme, çevrimdışı açılış, yeni sürüm uyarısı | PWA |

Hedefler ve puanlar tek dosyada durur: `src/config/rules.ts`.

## Komutlar

```bash
npm install
npm run dev            # http://localhost:5173/app/
npm run build          # dist/  (gbntr.com/app/ altına göre derlenir)
npm run deploy:demo    # exportapp2024/gbn-app deneme yayınını günceller
npm run icons          # kökteki logolardan ikonları yeniden üretir
```

## Veri kaynağı: demo ↔ canlı

`src/api/types.ts` içindeki `Api` arayüzünün iki uygulaması var:

- `src/api/demo.ts`: Tarayıcıda (localStorage) çalışır ve kurgusal "Ankara İnşaat" grubunu kullanır. Üstteki "Üye değiştir" ile
  başka bir üyenin gözünden bakılır. Örneğin bir üyeye "Ziyarete geldim" denir, sonra o üyeye geçilip onaylanır.
- `src/api/pocketbase.ts`: Gerçek sunucuya bağlanır (`../server`, PocketBase). Yetki kuralları ve e-postalar sunucudadır.

Hangisinin kullanılacağını `.env.local` belirler (bkz. `.env.example`).

## Mail sistemi bağlama (giriş / kayıt sistemini açma)

1. `../server/README.md` → **"Mail sistemi bağlama"** adımları: SMTP bilgileri PocketBase paneline girilir ve
   `GBN_MAIL_ENABLED=true` yapılır.
2. Sunucu yayına alınır (ör. `https://api.gbntr.com`).
3. Bu klasörde `.env.local` (veya CI ortam değişkeni):
   ```
   VITE_AUTH_ENABLED=true
   VITE_PB_URL=https://api.gbntr.com
   ```
4. `npm run build`, ardından yayına alma. Demo butonu kaybolur; giriş, kayıt ve şifre sıfırlama gerçek sunucuyla çalışır.
5. Yöneticiler (Gökhan Bey, Aden Hanım) kayıt olur. Panelden `role=admin`, grup başkanı için `role=president` ve
   `status=active` yapılır.

## Yayın

- **Deneme:** `npm run deploy:demo` → exportapp2024 hesabındaki `gbn-app` reposunun `gh-pages` dalına itilir.
- **Kalıcı:** Planlanan adres `app.gbntr.com` gibi bir alt alan adı. Bu durumda `APP_BASE=/ npm run build` ile
  derlenir ve `dist/` statik olarak sunulur. Router hash tabanlı (`#/uyeler`) olduğu için sunucuda ek yönlendirme ayarı
  gerekmez.

## App Store / Google Play yolu

Uygulama mağazaya taşınmaya uygun şekilde kuruldu: hash router, göreli yollar, `viewport-fit=cover` / safe-area boşlukları,
dokunmatik hedefler ve tek kod tabanı.

- **Google Play:** PWA, hiç kod değişikliği olmadan **TWA** (Bubblewrap / PWABuilder) ile paketlenebilir.
- **Her iki mağaza:** **Capacitor** (`npm i @capacitor/core @capacitor/cli && npx cap init && npx cap add ios android`),
  `webDir: dist` ve `APP_BASE=./`. Push bildirim, kamera (QR okuma) gibi yerel özellikler Capacitor eklentileriyle eklenir.
