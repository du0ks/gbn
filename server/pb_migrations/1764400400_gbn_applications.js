/// <reference path="../pb_data/types.d.ts" />
/**
 * gbntr.com üyelik başvuru formu. Herkes başvuru oluşturabilir (KVKK onayı zorunlu),
 * yalnızca yöneticiler (role = admin / president) görebilir ve durumunu değiştirebilir.
 * Ayrıca tüm buluşmaların başlangıç saati 08:59 yapılır.
 */
const MANAGER = '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "president")';

migrate(
  (app) => {
    const applications = new Collection({
      type: "base",
      name: "applications",
      listRule: MANAGER,
      viewRule: MANAGER,
      createRule: "@request.body.kvkk = true && @request.body.status:isset = false",
      updateRule: MANAGER,
      deleteRule: null,
      fields: [
        { type: "text", name: "name", required: true, max: 160 },
        { type: "text", name: "phone", required: true, max: 40 },
        { type: "email", name: "email", required: true },
        { type: "text", name: "category", required: true, max: 160 },
        { type: "text", name: "message", max: 2000 },
        { type: "bool", name: "kvkk", required: true },
        { type: "text", name: "source", max: 60 },
        { type: "select", name: "status", values: ["new", "contacted", "accepted", "rejected"], maxSelect: 1 },
        { type: "text", name: "admin_note", max: 2000 },
        { type: "autodate", name: "created", onCreate: true },
        { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
      ],
      indexes: ["CREATE INDEX idx_applications_created ON applications (created)"],
    });
    app.save(applications);

    for (const r of app.findRecordsByFilter("events", 'start_time = "09:00"', "", 0, 0)) {
      r.set("start_time", "08:59");
      app.save(r);
    }
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId("applications"));
    for (const r of app.findRecordsByFilter("events", 'start_time = "08:59"', "", 0, 0)) {
      r.set("start_time", "09:00");
      app.save(r);
    }
  },
);
