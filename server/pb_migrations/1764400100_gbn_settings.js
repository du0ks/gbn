/// <reference path="../pb_data/types.d.ts" />
/**
 * Uygulama ayarları (ad, gönderici), Türkçe e-posta şablonları ve varsayılan grup.
 * SMTP bilgileri burada DEĞİL, Dashboard → Settings → Mail settings üzerinden girilir.
 */
const wrap = (title, inner) => `
<div style="font-family:Poppins,Inter,Arial,sans-serif;background:#f6f6f7;padding:24px">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #eee">
    <div style="background:#d33131;color:#fff;padding:18px 24px;font-size:20px;font-weight:700;letter-spacing:.5px">GBN · Güç Birliği Networking</div>
    <div style="padding:24px;color:#1f1f24;font-size:15px;line-height:1.6">
      <h2 style="margin:0 0 12px;font-size:18px">${title}</h2>
      ${inner}
    </div>
    <div style="padding:14px 24px;color:#8a8a93;font-size:12px;border-top:1px solid #eee">Bu e-posta GBN uygulaması tarafından gönderildi.</div>
  </div>
</div>`;
const btn = (href, label) =>
  `<p style="margin:20px 0"><a href="${href}" style="background:#d33131;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600;display:inline-block">${label}</a></p>`;

migrate(
  (app) => {
    const settings = app.settings();
    settings.meta.appName = "GBN";
    settings.meta.senderName = "GBN";
    settings.meta.senderAddress = "gbn@inovakademi.com";
    app.save(settings);

    const users = app.findCollectionByNameOrId("users");
    users.verificationTemplate.subject = "GBN e-posta adresinizi doğrulayın";
    users.verificationTemplate.body = wrap(
      "E-posta doğrulama",
      `<p>Merhaba {RECORD:name},</p><p>GBN başvurunuzu aldık. E-posta adresinizi doğrulamak için aşağıdaki butona tıklayın.</p>` +
        btn("{APP_URL}/_/#/auth/confirm-verification/{TOKEN}", "E-postamı doğrula") +
        `<p style="color:#8a8a93;font-size:13px">Bu başvuruyu siz yapmadıysanız bu e-postayı dikkate almayın.</p>`,
    );
    users.resetPasswordTemplate.subject = "GBN şifre sıfırlama";
    users.resetPasswordTemplate.body = wrap(
      "Şifre sıfırlama",
      `<p>Merhaba {RECORD:name},</p><p>Şifrenizi sıfırlamak için aşağıdaki butona tıklayın.</p>` +
        btn("{APP_URL}/_/#/auth/confirm-password-reset/{TOKEN}", "Yeni şifre belirle") +
        `<p style="color:#8a8a93;font-size:13px">Bu isteği siz yapmadıysanız bu e-postayı dikkate almayın; şifreniz değişmez.</p>`,
    );
    users.confirmEmailChangeTemplate.subject = "GBN e-posta değişikliğini onaylayın";
    users.confirmEmailChangeTemplate.body = wrap(
      "E-posta değişikliği",
      `<p>Merhaba {RECORD:name},</p><p>Yeni e-posta adresinizi onaylamak için aşağıdaki butona tıklayın.</p>` +
        btn("{APP_URL}/_/#/auth/confirm-email-change/{TOKEN}", "Onayla"),
    );
    users.authAlert.enabled = true;
    users.authAlert.emailTemplate.subject = "GBN hesabınıza yeni bir cihazdan giriş yapıldı";
    users.authAlert.emailTemplate.body = wrap(
      "Yeni giriş bildirimi",
      `<p>Merhaba {RECORD:name},</p><p>GBN hesabınıza yeni bir cihaz veya konumdan giriş yapıldı:</p><p><em>{ALERT_INFO}</em></p>` +
        `<p>Bu giriş size aitse herhangi bir işlem yapmanıza gerek yok. Size ait değilse lütfen hemen şifrenizi değiştirin.</p>`,
    );
    app.save(users);

    // varsayılan grup (kayıt olan üyeler buraya atanır)
    const groups = app.findCollectionByNameOrId("groups");
    const existing = app.findRecordsByFilter("groups", 'name = "Ankara İnşaat"', "", 1, 0);
    if (existing.length === 0) {
      const g = new Record(groups, { name: "Ankara İnşaat", city: "Ankara" });
      app.save(g);
    }
  },
  (app) => {
    // geri alma: ayar değişiklikleri bilinçli olarak bırakılır
  },
);
