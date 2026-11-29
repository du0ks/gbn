/// <reference path="../pb_data/types.d.ts" />
/**
 * GBN hook yardımcıları. *.pb.js olmadığı için otomatik yüklenmez;
 * hook'ların içinde `require(`${__hooks}/gbn_lib.js`)` ile çağrılır.
 */

const MANAGER_ROLES = ["admin", "president"];
const WARNING_DAYS = [60, 30]; // app/src/config/rules.ts → membershipWarningDays ile aynı

function env(name, def) {
  const v = $os.getenv(name);
  return v === "" || v === undefined || v === null ? def : v;
}

function appUrl(path) {
  let base = env("GBN_APP_URL", "https://gbntr.com/app/");
  if (!base.endsWith("/")) base += "/";
  if (!path) return base;
  return base + String(path).replace(/^\/+/, "");
}

function mailEnabled() {
  return env("GBN_MAIL_ENABLED", "false").toLowerCase() === "true";
}

/** Europe/Istanbul (UTC+3, yaz saati yok) takvim günü, YYYY-MM-DD */
function istanbulDate(offsetDays) {
  const ms = Date.now() + 3 * 3600 * 1000 + (offsetDays || 0) * 86400 * 1000;
  return new Date(ms).toISOString().slice(0, 10);
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Markalı HTML e-posta.
 * @param {string} title
 * @param {string[]} paragraphs düz metin paragrafları (kaçışlanır)
 * @param {{label:string,url:string}=} cta
 */
function emailHtml(title, paragraphs, cta) {
  const ps = (paragraphs || [])
    .map((p) => `<p style="margin:0 0 12px">${escapeHtml(p)}</p>`)
    .join("");
  const btn = cta
    ? `<p style="margin:20px 0 4px"><a href="${escapeHtml(cta.url)}" style="background:#d33131;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600;display:inline-block">${escapeHtml(cta.label)}</a></p>`
    : "";
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f6f6f7">
<div style="font-family:Poppins,Inter,Arial,Helvetica,sans-serif;background:#f6f6f7;padding:24px 12px">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #ececef">
    <div style="background:#d33131;color:#ffffff;padding:18px 24px;font-size:20px;font-weight:700;letter-spacing:.4px">GBN <span style="font-weight:400;opacity:.9;font-size:14px">· Güç Birliği Networking</span></div>
    <div style="padding:24px;color:#1f1f24;font-size:15px;line-height:1.6">
      <h2 style="margin:0 0 14px;font-size:18px;color:#1f1f24">${escapeHtml(title)}</h2>
      ${ps}${btn}
    </div>
    <div style="padding:14px 24px;color:#8a8a93;font-size:12px;border-top:1px solid #ececef">Bu e-posta GBN uygulaması tarafından otomatik gönderildi. <a href="${escapeHtml(appUrl())}" style="color:#d33131">gbntr.com</a></div>
  </div>
</div></body></html>`;
}

/**
 * E-posta gönderir. Hata asla dışarı fırlatılmaz; GBN_MAIL_ENABLED=true değilse yalnızca loglanır.
 * @param {string|string[]} to
 */
function sendMail(app, to, subject, title, paragraphs, cta) {
  const list = (Array.isArray(to) ? to : [to]).filter((a) => a && String(a).includes("@"));
  if (!list.length) return false;
  try {
    if (!mailEnabled()) {
      app.logger().info("GBN mail (devre dışı, gönderilmedi)", "to", list.join(", "), "subject", subject);
      return false;
    }
    const meta = app.settings().meta;
    for (const address of list) {
      try {
        const message = new MailerMessage({
          from: { address: meta.senderAddress || "gbn@inovakademi.com", name: meta.senderName || "GBN" },
          to: [{ address }],
          subject,
          html: emailHtml(title, paragraphs, cta),
        });
        app.newMailClient().send(message);
      } catch (err) {
        app.logger().error("GBN mail gönderilemedi", "to", address, "subject", subject, "error", String(err));
      }
    }
    return true;
  } catch (err) {
    try {
      app.logger().error("GBN mail hatası", "error", String(err));
    } catch (_) {}
    return false;
  }
}

/** Uygulama içi bildirim oluşturur; hata isteği bozmaz. */
function notify(app, userId, type, title, body, link) {
  if (!userId) return;
  try {
    const col = app.findCollectionByNameOrId("notifications");
    const rec = new Record(col);
    rec.set("user", userId);
    rec.set("type", type);
    rec.set("title", title);
    rec.set("body", body || "");
    rec.set("link", link || "");
    rec.set("read", false);
    app.save(rec);
  } catch (err) {
    try {
      app.logger().error("GBN bildirim oluşturulamadı", "user", userId, "type", type, "error", String(err));
    } catch (_) {}
  }
}

function findUser(app, id) {
  if (!id) return null;
  try {
    return app.findRecordById("users", id);
  } catch (_) {
    return null;
  }
}

function userName(app, id) {
  const u = findUser(app, id);
  return (u && u.getString("name")) || "Bir üye";
}

function isManager(rec) {
  return !!rec && MANAGER_ROLES.includes(rec.getString("role")) && rec.getString("status") === "active";
}

/** Tüm aktif admin'ler + grubun aktif başkanları (tekilleştirilmiş). */
function managersFor(app, groupId) {
  const out = [];
  const seen = {};
  const push = (r) => {
    if (r && !seen[r.id]) {
      seen[r.id] = true;
      out.push(r);
    }
  };
  try {
    app.findRecordsByFilter("users", 'role = "admin" && status = "active"', "", 0, 0).forEach(push);
    if (groupId) {
      app
        .findRecordsByFilter("users", 'role = "president" && status = "active" && group = {:g}', "", 0, 0, { g: groupId })
        .forEach(push);
    }
  } catch (err) {
    app.logger().error("GBN yönetici listesi alınamadı", "error", String(err));
  }
  return out;
}

function defaultGroupId(app) {
  try {
    const gs = app.findRecordsByFilter("groups", "", "created", 1, 0);
    return gs.length ? gs[0].id : "";
  } catch (_) {
    return "";
  }
}

/** Kullanıcı hatası: istemci `data.gbn.message` alanından Türkçe mesajı okur. */
function userError(message) {
  return new BadRequestError(message, { gbn: new ValidationError("gbn_error", message) });
}

function firstName(name) {
  return String(name || "").trim().split(/\s+/)[0] || "";
}

function trDate(ymd) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd || ""));
  if (!m) return String(ymd || "");
  const months = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  return `${parseInt(m[3], 10)} ${months[parseInt(m[2], 10) - 1]} ${m[1]}`;
}

// ---------- olay bildirimleri ----------

function sendWelcome(app, user) {
  const name = user.getString("name");
  notify(
    app,
    user.id,
    "system",
    "GBN'ye hoş geldiniz",
    "Üyeliğiniz onaylandı. Ziyaretlerinizi, iş yönlendirmelerinizi ve misafirlerinizi buradan takip edebilirsiniz.",
    "/",
  );
  sendMail(
    app,
    user.email(),
    "GBN üyeliğiniz onaylandı",
    `Hoş geldiniz, ${firstName(name)}!`,
    [
      `Merhaba ${name},`,
      "Güç Birliği Networking (GBN) üyeliğiniz onaylandı. Artık uygulamaya giriş yaparak grup üyelerini görebilir, ziyaretlerinizi ve iş yönlendirmelerinizi kaydedebilirsiniz.",
      "Hedeflerimiz: her ay 3 üye ziyareti, 3 iş yönlendirmesi ve yılda bir stratejik ziyaret. Başarılar dileriz!",
    ],
    { label: "Uygulamayı aç", url: appUrl() },
  );
}

/**
 * Günlük görev: üyelik bitiş uyarıları (60/30 gün) ve doğum günleri.
 * @param {string=} dateOverride test için YYYY-MM-DD
 */
function runDaily(app, dateOverride) {
  const today = dateOverride && /^\d{4}-\d{2}-\d{2}$/.test(dateOverride) ? dateOverride : istanbulDate(0);
  const plus = (n) => {
    const d = new Date(today + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const result = { date: today, membershipWarnings: 0, birthdays: 0 };

  // --- üyelik bitiş uyarıları ---
  for (const days of WARNING_DAYS) {
    const target = plus(days);
    let rows = [];
    try {
      rows = app.findRecordsByFilter("users", 'status = "active" && membership_end = {:d}', "", 0, 0, { d: target });
    } catch (err) {
      app.logger().error("GBN üyelik sorgusu", "error", String(err));
    }
    for (const m of rows) {
      result.membershipWarnings++;
      const name = m.getString("name");
      const when = days === 60 ? "2 ay" : days === 30 ? "1 ay" : `${days} gün`;
      notify(app, m.id, "membership", "Üyelik süreniz yaklaşıyor", `Üyeliğiniz ${when} içinde (${trDate(target)}) sona eriyor.`, `/uyeler/${m.id}`);
      sendMail(
        app,
        m.email(),
        `GBN üyeliğiniz ${when} içinde sona eriyor`,
        "Üyelik yenileme hatırlatması",
        [
          `Merhaba ${name},`,
          `GBN üyeliğiniz ${trDate(target)} tarihinde, yani ${when} içinde sona eriyor.`,
          "Üyeliğinizi yenilemek için grup başkanınız veya GBN yönetimiyle iletişime geçebilirsiniz.",
        ],
        { label: "Uygulamayı aç", url: appUrl() },
      );
      const managers = managersFor(app, m.getString("group")).filter((x) => x.id !== m.id);
      for (const mg of managers) {
        notify(app, mg.id, "membership", "Üyelik süresi yaklaşıyor", `${name} adlı üyenin üyeliği ${when} içinde sona eriyor.`, `/uyeler/${m.id}`);
      }
      sendMail(
        app,
        managers.map((x) => x.email()),
        `Üyelik bitişi: ${name} (${when})`,
        "Üyelik bitiş bildirimi",
        [
          `${name} (${m.getString("company") || "-"}) adlı üyenin üyeliği ${trDate(target)} tarihinde sona eriyor (${when} kaldı).`,
          `İletişim: ${m.email()}${m.getString("phone") ? " · " + m.getString("phone") : ""}`,
        ],
        { label: "Üye profilini aç", url: appUrl(`uyeler/${m.id}`) },
      );
    }
  }

  // --- doğum günleri ---
  const md = today.slice(5); // MM-DD
  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const year = parseInt(today.slice(0, 4), 10);
  let active = [];
  try {
    active = app.findRecordsByFilter("users", 'status = "active"', "", 0, 0);
  } catch (err) {
    app.logger().error("GBN doğum günü sorgusu", "error", String(err));
  }
  for (const p of active) {
    const b = p.getString("birthday");
    if (!b || b.length < 10) continue;
    const bmd = b.slice(5, 10);
    const matches = bmd === md || (bmd === "02-29" && md === "02-28" && !isLeap(year));
    if (!matches) continue;
    result.birthdays++;
    const name = p.getString("name");
    const group = p.getString("group");
    for (const other of active) {
      if (other.id === p.id || other.getString("group") !== group) continue;
      notify(app, other.id, "birthday", "Bugün doğum günü", `${name} bugün doğum gününü kutluyor. Bir tebrik mesajı gönderin.`, `/uyeler/${p.id}`);
    }
    sendMail(
      app,
      p.email(),
      `İyi ki doğdunuz, ${firstName(name)}!`,
      "Doğum gününüz kutlu olsun!",
      [
        `Sevgili ${name},`,
        "Güç Birliği Networking ailesi olarak doğum gününüzü en içten dileklerimizle kutlarız. Sağlık, mutluluk ve bol kazançlı bir yıl dileriz.",
      ],
      { label: "GBN uygulaması", url: appUrl() },
    );
  }

  app.logger().info("GBN günlük görev tamamlandı", "date", today, "membership", result.membershipWarnings, "birthdays", result.birthdays);
  return result;
}

const REFERRAL_LABELS = { sent: "gönderildi", accepted: "teyit edildi", won: "işe dönüştü", lost: "olumsuz sonuçlandı" };

module.exports = {
  REFERRAL_LABELS,
  env,
  appUrl,
  istanbulDate,
  emailHtml,
  sendMail,
  notify,
  findUser,
  userName,
  isManager,
  managersFor,
  defaultGroupId,
  userError,
  firstName,
  trDate,
  sendWelcome,
  runDaily,
};
