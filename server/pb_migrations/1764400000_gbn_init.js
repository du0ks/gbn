/// <reference path="../pb_data/types.d.ts" />
/**
 * GBN ilk şema: groups, users (genişletme), visits, referrals, guests,
 * strategic_visits, events, notifications.
 *
 * Kural ifadelerinde kullanılan kısaltmalar:
 *  ACTIVE  = oturum açmış ve durumu "active" olan üye
 *  MANAGER = aktif ve rolü admin veya president olan üye
 */
const ACTIVE = '@request.auth.id != "" && @request.auth.status = "active"';
const IS_MANAGER = '(@request.auth.role = "admin" || @request.auth.role = "president")';
const MANAGER = `${ACTIVE} && ${IS_MANAGER}`;
const DATE_RE = "^\\d{4}-\\d{2}-\\d{2}$";
const DATE_OR_EMPTY_RE = "^$|^\\d{4}-\\d{2}-\\d{2}$";

const autodates = () => [
  { type: "autodate", name: "created", onCreate: true, onUpdate: false },
  { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
];

migrate(
  (app) => {
    // ---------- groups ----------
    const groups = new Collection({
      type: "base",
      name: "groups",
      listRule: "",
      viewRule: "",
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { type: "text", name: "name", required: true, max: 120 },
        { type: "text", name: "city", max: 80 },
        ...autodates(),
      ],
    });
    app.save(groups);

    // ---------- users (varsayılan auth koleksiyonunu genişlet) ----------
    const users = app.findCollectionByNameOrId("users");
    const add = (f) => {
      if (!users.fields.getByName(f.name)) users.fields.add(f);
    };
    add(new TextField({ name: "name", max: 120 }));
    add(new TextField({ name: "phone", max: 40 }));
    add(new TextField({ name: "company", max: 160 }));
    add(new TextField({ name: "category", max: 120 }));
    add(new TextField({ name: "title", max: 120 }));
    add(new TextField({ name: "bio", max: 3000 }));
    add(new TextField({ name: "website", max: 300 }));
    add(new TextField({ name: "address", max: 300 }));
    add(
      new FileField({
        name: "avatar",
        maxSelect: 1,
        maxSize: 5 * 1024 * 1024,
        mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
        thumbs: ["200x200"],
      }),
    );
    add(new RelationField({ name: "group", collectionId: groups.id, maxSelect: 1, cascadeDelete: false }));
    add(new SelectField({ name: "role", values: ["member", "president", "admin"], maxSelect: 1 }));
    add(new SelectField({ name: "status", values: ["pending", "active", "passive"], maxSelect: 1 }));
    add(new TextField({ name: "birthday", pattern: DATE_OR_EMPTY_RE }));
    add(new TextField({ name: "membership_start", pattern: DATE_OR_EMPTY_RE }));
    add(new TextField({ name: "membership_end", pattern: DATE_OR_EMPTY_RE }));
    add(new TextField({ name: "referred_by", max: 160 }));

    const selfOnlyProfileFields = [
      "role",
      "status",
      "group",
      "membership_start",
      "membership_end",
      "verified",
    ]
      .map((f) => `@request.body.${f}:isset = false`)
      .join(" && ");

    // aktif üyeler aktif/pasif üyeleri görür; bekleyen başvuruları yalnızca yöneticiler görür
    users.listRule = `id = @request.auth.id || (${ACTIVE} && (status != "pending" || ${IS_MANAGER}))`;
    users.viewRule = users.listRule;
    users.createRule = ""; // kayıt herkese açık; hook status=pending, role=member zorlar
    users.updateRule =
      `(id = @request.auth.id && ${selfOnlyProfileFields})` +
      ` || (${ACTIVE} && (@request.auth.role = "admin" || (@request.auth.role = "president" && group = @request.auth.group)))`;
    users.deleteRule = null;
    users.manageRule = null;
    users.addIndex("idx_users_group_status", false, "`group`, `status`", "");
    app.save(users);

    const usersId = users.id;
    const userRel = (name, required = true) =>
      ({ type: "relation", name, collectionId: usersId, maxSelect: 1, required, cascadeDelete: true });

    // ---------- visits ----------
    const visits = new Collection({
      type: "base",
      name: "visits",
      listRule: ACTIVE,
      viewRule: ACTIVE,
      createRule: `${ACTIVE} && @request.body.visitor = @request.auth.id && @request.body.host != @request.auth.id`,
      // ayrıntılı kontrol hook'ta: yalnızca status değişir, decided_at sunucuda yazılır
      updateRule: `${ACTIVE} && host = @request.auth.id && status = "pending" && (@request.body.status = "confirmed" || @request.body.status = "rejected")`,
      deleteRule: null,
      fields: [
        userRel("visitor"),
        userRel("host"),
        { type: "text", name: "date", required: true, pattern: DATE_RE },
        { type: "text", name: "note", max: 2000 },
        { type: "select", name: "status", values: ["pending", "confirmed", "rejected"], maxSelect: 1, required: true },
        { type: "date", name: "decided_at" },
        ...autodates(),
      ],
      indexes: [
        "CREATE INDEX idx_visits_host ON visits (host)",
        "CREATE INDEX idx_visits_visitor ON visits (visitor)",
      ],
    });
    app.save(visits);

    // ---------- referrals ----------
    const referrals = new Collection({
      type: "base",
      name: "referrals",
      listRule: ACTIVE,
      viewRule: ACTIVE,
      createRule: `${ACTIVE} && @request.body.from_user = @request.auth.id && @request.body.to_user != @request.auth.id`,
      updateRule: `${ACTIVE} && to_user = @request.auth.id`,
      deleteRule: null,
      fields: [
        userRel("from_user"),
        userRel("to_user"),
        { type: "text", name: "client_name", required: true, max: 200 },
        { type: "text", name: "client_phone", max: 40 },
        { type: "text", name: "description", required: true, max: 3000 },
        { type: "number", name: "estimated_amount", min: 0 },
        { type: "number", name: "closed_amount", min: 0 },
        { type: "select", name: "status", values: ["sent", "accepted", "won", "lost"], maxSelect: 1, required: true },
        { type: "text", name: "date", required: true, pattern: DATE_RE },
        ...autodates(),
      ],
      indexes: [
        "CREATE INDEX idx_referrals_from ON referrals (from_user)",
        "CREATE INDEX idx_referrals_to ON referrals (to_user)",
      ],
    });
    app.save(referrals);

    // ---------- guests ----------
    const guests = new Collection({
      type: "base",
      name: "guests",
      listRule: ACTIVE,
      viewRule: ACTIVE,
      createRule: `${ACTIVE} && @request.body.inviter = @request.auth.id`,
      updateRule: `${ACTIVE} && (inviter = @request.auth.id || ${IS_MANAGER}) && (@request.body.inviter:isset = false || @request.body.inviter = inviter)`,
      deleteRule: `${ACTIVE} && (inviter = @request.auth.id || ${IS_MANAGER})`,
      fields: [
        userRel("inviter"),
        { type: "text", name: "name", required: true, max: 160 },
        { type: "text", name: "company", max: 160 },
        { type: "text", name: "category", max: 120 },
        { type: "text", name: "phone", max: 40 },
        { type: "email", name: "email" },
        { type: "text", name: "event_date", required: true, pattern: DATE_RE },
        { type: "bool", name: "attended" },
        ...autodates(),
      ],
    });
    app.save(guests);

    // ---------- strategic_visits ----------
    const strategic = new Collection({
      type: "base",
      name: "strategic_visits",
      listRule: ACTIVE,
      viewRule: ACTIVE,
      createRule: `${ACTIVE} && @request.body.organizer = @request.auth.id`,
      updateRule: `${ACTIVE} && (organizer = @request.auth.id || ${IS_MANAGER}) && (@request.body.organizer:isset = false || @request.body.organizer = organizer)`,
      deleteRule: MANAGER,
      fields: [
        userRel("organizer"),
        { type: "text", name: "title", required: true, max: 200 },
        { type: "text", name: "place", required: true, max: 200 },
        { type: "text", name: "date", required: true, pattern: DATE_RE },
        { type: "text", name: "description", max: 3000 },
        { type: "relation", name: "participants", collectionId: usersId, maxSelect: 999, cascadeDelete: false },
        { type: "select", name: "status", values: ["planned", "done", "cancelled"], maxSelect: 1, required: true },
        ...autodates(),
      ],
    });
    app.save(strategic);

    // ---------- events ----------
    const events = new Collection({
      type: "base",
      name: "events",
      listRule: "",
      viewRule: "",
      createRule: MANAGER,
      updateRule: MANAGER,
      deleteRule: MANAGER,
      fields: [
        { type: "text", name: "title", required: true, max: 200 },
        { type: "text", name: "date", required: true, max: 40 }, // YYYY-MM-DD veya ISO tarih-saat
        { type: "text", name: "location", max: 200 },
        { type: "text", name: "description", max: 5000 },
        { type: "json", name: "program", maxSize: 100000 },
        ...autodates(),
      ],
    });
    app.save(events);

    // ---------- notifications ----------
    const notifications = new Collection({
      type: "base",
      name: "notifications",
      listRule: "user = @request.auth.id",
      viewRule: "user = @request.auth.id",
      createRule: null, // yalnızca sunucu hook'ları oluşturur
      updateRule:
        "user = @request.auth.id && @request.body.user:isset = false && @request.body.type:isset = false && @request.body.title:isset = false && @request.body.body:isset = false && @request.body.link:isset = false",
      deleteRule: "user = @request.auth.id",
      fields: [
        userRel("user"),
        {
          type: "select",
          name: "type",
          values: [
            "visit_request",
            "visit_confirmed",
            "visit_rejected",
            "referral_received",
            "referral_update",
            "birthday",
            "membership",
            "system",
          ],
          maxSelect: 1,
          required: true,
        },
        { type: "text", name: "title", required: true, max: 200 },
        { type: "text", name: "body", max: 2000 },
        { type: "text", name: "link", max: 300 },
        { type: "bool", name: "read" },
        ...autodates(),
      ],
      indexes: ["CREATE INDEX idx_notifications_user ON notifications (user, created)"],
    });
    app.save(notifications);
  },
  (app) => {
    for (const name of ["notifications", "events", "strategic_visits", "guests", "referrals", "visits"]) {
      try {
        app.delete(app.findCollectionByNameOrId(name));
      } catch (_) {}
    }
    const users = app.findCollectionByNameOrId("users");
    for (const f of [
      "phone",
      "company",
      "category",
      "title",
      "bio",
      "website",
      "address",
      "group",
      "role",
      "status",
      "birthday",
      "membership_start",
      "membership_end",
      "referred_by",
    ]) {
      users.fields.removeByName(f);
    }
    users.removeIndex("idx_users_group_status");
    app.save(users);
    try {
      app.delete(app.findCollectionByNameOrId("groups"));
    } catch (_) {}
  },
);
