# GBN sunucusu (PocketBase)

GBN uygulamasının (`app/`) canlı veri kaynağı. Tek bir [PocketBase](https://pocketbase.io) ikili dosyası, SQLite veritabanı ve JS hook'larından oluşur.

| Klasör / dosya | İçerik |
| --- | --- |
| `pb_migrations/` | Koleksiyonlar, API kuralları, Türkçe e-posta şablonları, varsayılan grup ("Ankara İnşaat") |
| `pb_hooks/gbn.pb.js` | İş kuralları, bildirimler, e-postalar, günlük görev (cron) |
| `pb_hooks/gbn_lib.js` | Yardımcılar: e-posta şablonu, bildirim, günlük görev |
| `seed/seed.mjs` | Yerel test için örnek üyeler ve etkinlik |
| `test/api.test.mjs` | Uçtan uca test (uygulamanın gerçek istemcisini `app/src/api/pocketbase.ts` kullanır) |
| `pocketbase`, `pb_data/` | İkili dosya ve veritabanı, **git'e girmez** |

Sürüm: PocketBase **v0.40.6** (linux amd64).

## Yerelde çalıştırma

```bash
cd server
# ikili dosya yoksa indirin:
curl -L -o pb.zip https://github.com/pocketbase/pocketbase/releases/download/v0.40.6/pocketbase_0.40.6_linux_amd64.zip
unzip pb.zip pocketbase && rm pb.zip

./pocketbase superuser upsert admin@gbn.local 'Test12345!'   # panel yöneticisi
./pocketbase serve --http=127.0.0.1:8090                       # migration'lar otomatik uygulanır
```

- Panel: http://127.0.0.1:8090/_/
- Örnek veri (ayrı terminalde): `node seed/seed.mjs` → üyelerin şifresi `Gbn12345!` (`murat@ornek.com` grup başkanı, `deniz@ornek.com` admin).
- Test: `node test/api.test.mjs` (Node 22.18+ veya 24; çalışan sunucu ve yukarıdaki superuser gerekir).
- Uygulamayı bu sunucuya bağlamak için `app/.env.local`:
  ```
  VITE_AUTH_ENABLED=true
  VITE_PB_URL=http://127.0.0.1:8090
  ```

### Ortam değişkenleri

| Değişken | Varsayılan | Açıklama |
| --- | --- | --- |
| `GBN_MAIL_ENABLED` | `false` | `true` olmadıkça hook e-postaları gönderilmez, yalnızca loglanır (Panel → Logs) |
| `GBN_APP_URL` | `https://gbntr.com/app/` | E-postalardaki bağlantıların adresi |
| `GBN_REQUIRE_VERIFIED` | `false` | `true` ise e-postasını doğrulamamış üye giriş yapamaz |

## Roller ve kurallar (özet)

- **Durum:** `pending` (başvuru) → `active` → `passive`. Yalnızca `active` üyeler giriş yapabilir ve veri görebilir.
- **Rol:** `member`, `president` (grup başkanı, yalnızca kendi grubunu yönetir), `admin` (tüm gruplar; admin rolünü yalnızca admin verebilir).
- **Kayıt** herkese açıktır; sunucu `status=pending`, `role=member` zorlar ve grubun yöneticilerine bildirim + e-posta gönderir.
- Üye kendi profilini düzenler; rol, durum, grup ve üyelik tarihlerini değiştiremez. Bunları admin/başkan değiştirir.
- Başvuru aktif edildiğinde üyelik başlangıcı (bugün) ve bitişi (+1 yıl) boşsa otomatik doldurulur, hoş geldin e-postası gider.
- **Ziyaret:** üye yalnızca kendi adına, başkası için bildirir (`pending`). Yalnızca ağırlayan üye `confirmed`/`rejected` yapabilir; bir kez karar verilir.
- **Yönlendirme:** gönderen kendi adına oluşturur; durumu ve kapanış tutarını yalnızca alan üye günceller.
- **Misafir:** katılımı davet eden veya yönetici işaretler. **Stratejik ziyaret:** durumu organizatör veya yönetici değiştirir.
- **Bildirimler** yalnızca sunucu tarafından oluşturulur; üye sadece kendininkini görür ve okundu işaretler.
- **Günlük görev** her gün 09:00 (İstanbul): üyelik bitişine tam 60 ve 30 gün kalan üyeye, tüm adminlere ve grup başkanına e-posta + bildirim; doğum günü olan üyeye tebrik e-postası, grubun diğer aktif üyelerine bildirim. Elle tetikleme: `POST /api/gbn/daily?date=YYYY-MM-DD` (superuser token ile).

## VPS'e kurulum (ör. api.gbntr.com)

```bash
# sunucuda
sudo useradd -r -m -d /opt/gbn -s /usr/sbin/nologin gbn
sudo mkdir -p /opt/gbn && cd /opt/gbn
# repodaki server/ klasörünün içeriğini kopyalayın (pb_migrations, pb_hooks) ve ikili dosyayı indirin
sudo chown -R gbn:gbn /opt/gbn
```

`/etc/systemd/system/gbn.service`:

```ini
[Unit]
Description=GBN PocketBase
After=network.target

[Service]
User=gbn
Group=gbn
WorkingDirectory=/opt/gbn
ExecStart=/opt/gbn/pocketbase serve --http=127.0.0.1:8090
Environment=GBN_APP_URL=https://gbntr.com/app/
Environment=GBN_MAIL_ENABLED=false
Restart=always
RestartSec=5
LimitNOFILE=4096

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now gbn
journalctl -u gbn -f
```

DNS'te `api.gbntr.com` için VPS IP'sine A kaydı açın.

**Caddy** (`/etc/caddy/Caddyfile`, HTTPS sertifikası otomatik):

```
api.gbntr.com {
    request_body {
        max_size 10MB
    }
    reverse_proxy 127.0.0.1:8090
}
```

**nginx** alternatifi (certbot ile sertifika alındıktan sonra):

```nginx
server {
    listen 443 ssl http2;
    server_name api.gbntr.com;
    # ssl_certificate ... (certbot)
    client_max_body_size 10M;
    location / {
        proxy_pass http://127.0.0.1:8090;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Connection '';
        proxy_buffering off;          # realtime (SSE) için gerekli
        proxy_read_timeout 360s;
    }
}
```

Kurulumdan sonra panelde (https://api.gbntr.com/_/):

1. **Settings → Application:** *Application URL* = `https://api.gbntr.com` (doğrulama/şifre sıfırlama bağlantıları bu adrese gider). Proxy arkasında olduğunuz için *User IP proxy headers* alanına `X-Forwarded-For` ekleyin.
2. **Settings → Backups:** otomatik yedek açın (ör. her gece), mümkünse S3 hedefi tanımlayın.
3. Uygulama farklı alan adındaysa (gbntr.com) CORS varsayılan olarak açıktır; ek ayar gerekmez.

## Yöneticiler için superuser oluşturma

Superuser = PocketBase paneline (`/_/`) giren teknik yönetici. Uygulamadaki "admin" rolünden ayrıdır.

```bash
cd /opt/gbn
sudo -u gbn ./pocketbase superuser upsert gokhan@ornek.com 'GüçlüBirŞifre!'
```

veya panelde **Settings → Superusers → New superuser**.

Uygulama içinde yönetici yapmak için: panelde **Collections → users** → kişiyi açın → `role` = `admin` (veya grup başkanı için `president`), `status` = `active`, `group` seçili olsun. Sonrasında bu kişi uygulamadaki Yönetim sayfasından başvuruları onaylayabilir.

## Mail sistemi bağlama

Mail altyapısı hazır olduğunda:

1. **Panel → Settings → Mail settings**
   - *Sender name:* `GBN` · *Sender address:* `gbn@inovakademi.com` (migration ile önceden doldurulmuştur)
   - *Use SMTP mail server* açın: SMTP host, port (genellikle 587 + TLS veya 465), kullanıcı adı ve şifre.
   - *Send test email* ile deneyin.
2. Sunucu ortamında `GBN_MAIL_ENABLED=true` yapın (systemd dosyasında `Environment=GBN_MAIL_ENABLED=true`) ve `sudo systemctl daemon-reload && sudo systemctl restart gbn`.
   Bu, hook e-postalarını açar: yeni başvuru, ziyaret talebi/kararı, yönlendirme bildirimi/güncellemesi, hoş geldin, üyelik bitiş uyarıları, doğum günü tebriği.
3. **Panel → Collections → users → ⚙ (Options) → Mail templates:** doğrulama, şifre sıfırlama, e-posta değişikliği ve yeni giriş uyarısı şablonları Türkçe olarak hazır gelir; isterseniz metinleri düzenleyin.
4. E-posta doğrulamasını zorunlu kılmak için `GBN_REQUIRE_VERIFIED=true` ekleyip servisi yeniden başlatın (doğrulamamış üye "Lütfen önce e-posta adresinizi doğrulayın" mesajı alır). Var olan üyeleri panelden `verified` işaretleyebilirsiniz.
5. Uygulamada (`app/.env.production` veya derleme ortamı):
   ```
   VITE_AUTH_ENABLED=true
   VITE_PB_URL=https://api.gbntr.com
   ```
   ardından `cd app && npm run build` ve yeniden yayınlayın.

E-posta gönderimi başarısız olsa bile istekler bozulmaz; hata **Panel → Logs** altında `GBN mail gönderilemedi` olarak görünür.

## Güncelleme

PocketBase'i güncellemeden önce `pb_data/` yedeği alın, yeni sürümü yerelde `node test/api.test.mjs` ile deneyin, sonra ikili dosyayı değiştirip servisi yeniden başlatın.
