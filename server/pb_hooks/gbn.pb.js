/// <reference path="../pb_data/types.d.ts" />
/**
 * GBN iş kuralları, bildirimler ve zamanlanmış görevler.
 * Not: her handler ayrı bir JS ortamında çalışır; yardımcılar handler içinde require edilir.
 */

// =====================================================================
// Oturum: bekleyen / pasif üyeler giriş yapamaz
// =====================================================================
onRecordAuthRequest((e) => {
  const lib = require(`${__hooks}/gbn_lib.js`);
  const status = e.record.getString("status");
  if (status === "pending" || status === "") {
    throw lib.userError("Başvurunuz henüz onaylanmadı.");
  }
  if (status === "passive") {
    throw lib.userError("Üyeliğiniz pasif durumda. Lütfen grup yönetimiyle iletişime geçin.");
  }
  if (lib.env("GBN_REQUIRE_VERIFIED", "false") === "true" && !e.record.verified()) {
    throw lib.userError("Lütfen önce e-posta adresinizi doğrulayın. Doğrulama bağlantısı e-postanıza gönderildi.");
  }
  e.next();
}, "users");

// =====================================================================
// users
// =====================================================================
onRecordCreateRequest((e) => {
  const lib = require(`${__hooks}/gbn_lib.js`);
  const privileged = e.hasSuperuserAuth() || lib.isManager(e.auth);
  const r = e.record;
  if (!privileged) {
    r.set("status", "pending");
    r.set("role", "member");
    r.set("membership_start", "");
    r.set("membership_end", "");
    r.setVerified(false);
  } else {
    if (!r.getString("role")) r.set("role", "member");
    if (!r.getString("status")) r.set("status", "pending");
  }
  // seçilen grup geçerli değilse varsayılan gruba ata
  const g = r.getString("group");
  let groupOk = false;
  if (g) {
    try {
      e.app.findRecordById("groups", g);
      groupOk = true;
    } catch (_) {}
  }
  if (!groupOk) r.set("group", lib.defaultGroupId(e.app));
  r.setEmailVisibility(true); // grup üyeleri birbirinin e-postasını görebilsin
  e.next();
}, "users");

onRecordAfterCreateSuccess((e) => {
  try {
    const lib = require(`${__hooks}/gbn_lib.js`);
    const u = e.record;
    if (u.getString("status") === "pending") {
      const name = u.getString("name") || u.email();
      const managers = lib.managersFor(e.app, u.getString("group"));
      for (const m of managers) {
        lib.notify(e.app, m.id, "system", "Yeni üyelik başvurusu", `${name} (${u.getString("company") || "-"}) GBN'ye katılmak için başvurdu.`, "/yonetim");
      }
      const ref = u.getString("referred_by");
      lib.sendMail(
        e.app,
        managers.map((m) => m.email()),
        `Yeni üyelik başvurusu: ${name}`,
        "Yeni üyelik başvurusu",
        [
          `${name} GBN'ye katılmak için başvurdu.`,
          `Firma: ${u.getString("company") || "-"} · Meslek: ${u.getString("category") || "-"}`,
          `İletişim: ${u.email()}${u.getString("phone") ? " · " + u.getString("phone") : ""}`,
          ref ? `Referans: ${ref}` : "Referans belirtilmedi.",
          "Başvuruyu onaylamak için uygulamadaki Yönetim sayfasını kullanabilirsiniz.",
        ],
        { label: "Başvuruyu incele", url: lib.appUrl("yonetim") },
      );
    }
  } catch (err) {
    e.app.logger().error("GBN kayıt bildirimi", "error", String(err));
  }
  e.next();
}, "users");

onRecordUpdateRequest((e) => {
  const lib = require(`${__hooks}/gbn_lib.js`);
  const r = e.record;
  const orig = r.original();
  const wasActive = orig.getString("status") === "active";

  if (!e.hasSuperuserAuth() && e.auth) {
    const actorRole = e.auth.getString("role");
    const isSelf = e.auth.id === r.id;
    if (!isSelf && actorRole !== "admin") {
      if (orig.getString("role") === "admin") throw lib.userError("Yönetici hesaplarını yalnızca yöneticiler düzenleyebilir.");
      if (r.getString("role") === "admin") throw lib.userError("Yönetici rolünü yalnızca yöneticiler verebilir.");
      if (r.getString("group") !== orig.getString("group")) throw lib.userError("Üyeyi başka bir gruba yalnızca yöneticiler taşıyabilir.");
    }
    if (isSelf && actorRole !== "admin" && r.getString("role") === "admin" && orig.getString("role") !== "admin") {
      throw lib.userError("Yönetici rolünü yalnızca yöneticiler verebilir.");
    }
  }

  const becameActive = !wasActive && r.getString("status") === "active";
  if (becameActive) {
    const today = lib.istanbulDate(0);
    if (!r.getString("membership_start")) r.set("membership_start", today);
    if (!r.getString("membership_end")) {
      const d = new Date(r.getString("membership_start") + "T12:00:00Z");
      d.setUTCFullYear(d.getUTCFullYear() + 1);
      r.set("membership_end", d.toISOString().slice(0, 10));
    }
  }

  e.next();

  if (becameActive) {
    try {
      lib.sendWelcome(e.app, r);
    } catch (err) {
      e.app.logger().error("GBN hoş geldin e-postası", "error", String(err));
    }
  }
}, "users");

// =====================================================================
// visits
// =====================================================================
onRecordCreateRequest((e) => {
  const lib = require(`${__hooks}/gbn_lib.js`);
  const r = e.record;
  if (!e.hasSuperuserAuth()) {
    if (!e.auth) throw lib.userError("Oturum açık değil.");
    r.set("visitor", e.auth.id);
    const host = r.getString("host");
    if (host === e.auth.id) throw lib.userError("Kendinizi ziyaret edemezsiniz.");
    const h = lib.findUser(e.app, host);
    if (!h || h.getString("status") !== "active") throw lib.userError("Ziyaret edilen üye bulunamadı.");
    const dup = e.app.findRecordsByFilter(
      "visits",
      'visitor = {:v} && host = {:h} && date = {:d} && status != "rejected"',
      "",
      1,
      0,
      { v: e.auth.id, h: host, d: r.getString("date") },
    );
    if (dup.length) throw lib.userError("Bu üye için aynı gün zaten bir ziyaret bildirdiniz.");
    r.set("status", "pending");
    r.set("decided_at", "");
  } else if (!r.getString("status")) {
    r.set("status", "pending");
  }
  e.next();
}, "visits");

onRecordAfterCreateSuccess((e) => {
  try {
    const lib = require(`${__hooks}/gbn_lib.js`);
    const v = e.record;
    if (v.getString("status") === "pending") {
      const visitorName = lib.userName(e.app, v.getString("visitor"));
      lib.notify(e.app, v.getString("host"), "visit_request", "Ziyaret onayı bekliyor", `${visitorName} sizi ziyaret ettiğini bildirdi.`, "/");
      const host = lib.findUser(e.app, v.getString("host"));
      if (host) {
        lib.sendMail(
          e.app,
          host.email(),
          `${visitorName} ziyaretinizi bildirdi`,
          "Ziyaret onayı bekliyor",
          [
            `Merhaba ${host.getString("name")},`,
            `${visitorName}, ${lib.trDate(v.getString("date"))} tarihinde sizi ziyaret ettiğini bildirdi.`,
            v.getString("note") ? `Not: ${v.getString("note")}` : "",
            "Ziyaret gerçekleştiyse uygulamadan onaylayın; onaylanan ziyaret ikinize de puan kazandırır.",
          ].filter(Boolean),
          { label: "Ziyareti onayla", url: lib.appUrl() },
        );
      }
    }
  } catch (err) {
    e.app.logger().error("GBN ziyaret bildirimi", "error", String(err));
  }
  e.next();
}, "visits");

onRecordUpdateRequest((e) => {
  const lib = require(`${__hooks}/gbn_lib.js`);
  const r = e.record;
  const orig = r.original();
  const before = orig.getString("status");
  if (!e.hasSuperuserAuth()) {
    if (!e.auth || orig.getString("host") !== e.auth.id) throw lib.userError("Bu ziyareti yalnızca ağırlayan üye onaylayabilir.");
    if (before !== "pending") throw lib.userError("Bu ziyaret zaten yanıtlandı.");
    const next = r.getString("status");
    if (next !== "confirmed" && next !== "rejected") throw lib.userError("Geçersiz ziyaret kararı.");
    // yalnızca durum değişebilir
    for (const f of ["visitor", "host", "date", "note"]) r.set(f, orig.get(f));
  }
  const decided = before === "pending" && r.getString("status") !== "pending";
  if (decided) r.set("decided_at", new DateTime());

  e.next();

  if (decided) {
    try {
      const hostName = lib.userName(e.app, r.getString("host"));
      const ok = r.getString("status") === "confirmed";
      const visitorId = r.getString("visitor");
      if (ok) {
        lib.notify(e.app, visitorId, "visit_confirmed", "Ziyaretiniz onaylandı", `${hostName} ziyaretinizi onayladı. İkinize de puan eklendi.`, "/aktivite");
      } else {
        lib.notify(e.app, visitorId, "visit_rejected", "Ziyaret onaylanmadı", `${hostName} ziyaret bildiriminizi onaylamadı.`, "/aktivite");
      }
      const visitor = lib.findUser(e.app, visitorId);
      if (visitor) {
        lib.sendMail(
          e.app,
          visitor.email(),
          ok ? "Ziyaretiniz onaylandı" : "Ziyaret bildiriminiz onaylanmadı",
          ok ? "Ziyaretiniz onaylandı" : "Ziyaret onaylanmadı",
          [
            `Merhaba ${visitor.getString("name")},`,
            ok
              ? `${hostName}, ${lib.trDate(r.getString("date"))} tarihli ziyaretinizi onayladı. İkinize de puan eklendi.`
              : `${hostName}, ${lib.trDate(r.getString("date"))} tarihli ziyaret bildiriminizi onaylamadı.`,
          ],
          { label: "Aktivitelerim", url: lib.appUrl("aktivite") },
        );
      }
    } catch (err) {
      e.app.logger().error("GBN ziyaret karar bildirimi", "error", String(err));
    }
  }
}, "visits");

// =====================================================================
// referrals
// =====================================================================
onRecordCreateRequest((e) => {
  const lib = require(`${__hooks}/gbn_lib.js`);
  const r = e.record;
  if (!e.hasSuperuserAuth()) {
    if (!e.auth) throw lib.userError("Oturum açık değil.");
    r.set("from_user", e.auth.id);
    const to = r.getString("to_user");
    if (to === e.auth.id) throw lib.userError("Kendinize yönlendirme yapamazsınız.");
    const u = lib.findUser(e.app, to);
    if (!u || u.getString("status") !== "active") throw lib.userError("Yönlendirme yapılan üye bulunamadı.");
    r.set("status", "sent");
    r.set("closed_amount", 0);
    r.set("date", lib.istanbulDate(0));
  } else {
    if (!r.getString("status")) r.set("status", "sent");
    if (!r.getString("date")) r.set("date", lib.istanbulDate(0));
  }
  e.next();
}, "referrals");

onRecordAfterCreateSuccess((e) => {
  try {
    const lib = require(`${__hooks}/gbn_lib.js`);
    const r = e.record;
    const fromName = lib.userName(e.app, r.getString("from_user"));
    const client = r.getString("client_name");
    lib.notify(e.app, r.getString("to_user"), "referral_received", "Yeni iş yönlendirmesi", `${fromName} size "${client}" işini yönlendirdi.`, "/aktivite");
    const to = lib.findUser(e.app, r.getString("to_user"));
    if (to) {
      const est = r.getFloat("estimated_amount");
      lib.sendMail(
        e.app,
        to.email(),
        `${fromName} size iş yönlendirdi`,
        "Yeni iş yönlendirmesi",
        [
          `Merhaba ${to.getString("name")},`,
          `${fromName} size "${client}" işini yönlendirdi.`,
          r.getString("description"),
          r.getString("client_phone") ? `Müşteri telefonu: ${r.getString("client_phone")}` : "",
          est > 0 ? `Tahmini tutar: ${est.toLocaleString("tr-TR")} TL` : "",
          "Yönlendirmeyi aldığınızı uygulamadan teyit etmeyi unutmayın.",
        ].filter(Boolean),
        { label: "Yönlendirmeyi aç", url: lib.appUrl("aktivite") },
      );
    }
  } catch (err) {
    e.app.logger().error("GBN yönlendirme bildirimi", "error", String(err));
  }
  e.next();
}, "referrals");

onRecordUpdateRequest((e) => {
  const lib = require(`${__hooks}/gbn_lib.js`);
  const r = e.record;
  const orig = r.original();
  const before = orig.getString("status");
  if (!e.hasSuperuserAuth()) {
    if (!e.auth || orig.getString("to_user") !== e.auth.id) throw lib.userError("Bu yönlendirmeyi yalnızca alan üye güncelleyebilir.");
    const st = r.getString("status");
    if (!lib.REFERRAL_LABELS[st]) throw lib.userError("Geçersiz yönlendirme durumu.");
    for (const f of ["from_user", "to_user", "client_name", "client_phone", "description", "estimated_amount", "date"]) r.set(f, orig.get(f));
    if (st !== "won") r.set("closed_amount", orig.get("closed_amount"));
  }
  e.next();

  const after = r.getString("status");
  if (after !== before) {
    try {
      const client = r.getString("client_name");
      const label = lib.REFERRAL_LABELS[after] || after;
      lib.notify(e.app, r.getString("from_user"), "referral_update", "Yönlendirme güncellendi", `"${client}" yönlendirmeniz ${label}.`, "/aktivite");
      const from = lib.findUser(e.app, r.getString("from_user"));
      if (from) {
        const toName = lib.userName(e.app, r.getString("to_user"));
        const closed = r.getFloat("closed_amount");
        lib.sendMail(
          e.app,
          from.email(),
          `Yönlendirmeniz ${label}: ${client}`,
          "Yönlendirme güncellendi",
          [
            `Merhaba ${from.getString("name")},`,
            `${toName} adlı üyeye yaptığınız "${client}" yönlendirmesi ${label}.`,
            after === "won" && closed > 0 ? `İş tutarı: ${closed.toLocaleString("tr-TR")} TL` : "",
          ].filter(Boolean),
          { label: "Aktivitelerim", url: lib.appUrl("aktivite") },
        );
      }
    } catch (err) {
      e.app.logger().error("GBN yönlendirme güncelleme bildirimi", "error", String(err));
    }
  }
}, "referrals");

// =====================================================================
// guests / strategic_visits
// =====================================================================
onRecordCreateRequest((e) => {
  if (!e.hasSuperuserAuth()) {
    if (e.auth) e.record.set("inviter", e.auth.id);
    e.record.set("attended", false);
  }
  e.next();
}, "guests");

onRecordCreateRequest((e) => {
  if (!e.hasSuperuserAuth()) {
    if (e.auth) e.record.set("organizer", e.auth.id);
    e.record.set("status", "planned");
  } else if (!e.record.getString("status")) {
    e.record.set("status", "planned");
  }
  e.next();
}, "strategic_visits");

onRecordUpdateRequest((e) => {
  const lib = require(`${__hooks}/gbn_lib.js`);
  const st = e.record.getString("status");
  if (!["planned", "done", "cancelled"].includes(st)) throw lib.userError("Geçersiz durum.");
  e.next();
}, "strategic_visits");

// =====================================================================
// Günlük görev: 09:00 Europe/Istanbul (= 06:00 UTC; PocketBase cron UTC çalışır)
// =====================================================================
cronAdd("gbn_daily", "0 6 * * *", () => {
  try {
    const lib = require(`${__hooks}/gbn_lib.js`);
    lib.runDaily($app);
  } catch (err) {
    $app.logger().error("GBN günlük görev hatası", "error", String(err));
  }
});

// Elle tetikleme / test: POST /api/gbn/daily?date=YYYY-MM-DD (yalnızca superuser)
routerAdd(
  "POST",
  "/api/gbn/daily",
  (e) => {
    const lib = require(`${__hooks}/gbn_lib.js`);
    const date = e.request.url.query().get("date");
    return e.json(200, lib.runDaily(e.app, date));
  },
  $apis.requireSuperuserAuth(),
);

// ---------- gbntr.com üyelik başvurusu: durum "new", yöneticilere bildirim + e-posta ----------
onRecordCreate((e) => {
  e.record.set("status", "new");
  e.next();
}, "applications");

onRecordAfterCreateSuccess((e) => {
  try {
    const lib = require(`${__hooks}/gbn_lib.js`);
    const a = e.record;
    const managers = lib.managersFor(e.app, "");
    for (const m of managers) {
      lib.notify(e.app, m.id, "system", "Web sitesinden üyelik başvurusu", `${a.getString("name")} (${a.getString("category")}) başvuru formunu doldurdu.`, "/yonetim");
    }
    lib.sendMail(
      e.app,
      [...managers.map((m) => m.email()), lib.env("GBN_APPLICATION_MAIL", "gbn@inovakademi.com")],
      `Web sitesinden üyelik başvurusu: ${a.getString("name")}`,
      "Yeni üyelik başvurusu (gbntr.com)",
      [
        `Ad Soyad: ${a.getString("name")}`,
        `Telefon: ${a.getString("phone")} · E-posta: ${a.getString("email")}`,
        `Başvurulan kategori: ${a.getString("category")}`,
        a.getString("message") ? `Not: ${a.getString("message")}` : "Ek not yok.",
        "KVKK onayı verildi.",
      ],
      { label: "Başvuruları gör", url: lib.appUrl("yonetim") },
    );
  } catch (err) {
    e.app.logger().error("GBN başvuru bildirimi", "error", String(err));
  }
  e.next();
}, "applications");
