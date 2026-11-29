/// <reference path="../pb_data/types.d.ts" />
/**
 * Etkinliklere saat alanları + 2026-12 / 2027 aylık buluşma takvimi (hepsi Cumartesi 09:00–12:00).
 * Aynı liste uygulamada: app/src/config/events.ts
 */
const DATES = [
  "2026-12-12", "2027-01-16", "2027-02-06", "2027-03-20", "2027-04-03", "2027-05-08", "2027-06-12",
  "2027-07-10", "2027-08-21", "2027-09-11", "2027-10-23", "2027-11-27", "2027-12-18",
];
const PROGRAM = [
  { title: "Tanışma toplantısı", description: "Katılımcılar kendini ve işini kısaca tanıtır." },
  { title: "Spesifik talepler", description: "Herkes aradığı kontağı, ürünü veya iş ortağını net bir talep olarak paylaşır." },
  { title: "Konuk konuşmacı sunumu", description: "Buluşma, alanında deneyimli bir konuşmacının sunumuyla sona erer." },
];

migrate(
  (app) => {
    const events = app.findCollectionByNameOrId("events");
    if (!events.fields.getByName("start_time")) events.fields.add(new TextField({ name: "start_time", max: 5 }));
    if (!events.fields.getByName("end_time")) events.fields.add(new TextField({ name: "end_time", max: 5 }));
    app.save(events);

    for (const date of DATES) {
      const found = app.findRecordsByFilter("events", "date ~ {:d}", "", 1, 0, { d: date });
      if (found.length) continue;
      app.save(
        new Record(events, {
          title: "GBN Aylık Networking Buluşması",
          date,
          start_time: "09:00",
          end_time: "12:00",
          location: "Mekân duyuruda açıklanacak",
          description: "Buluşma tanışma toplantısıyla başlar, spesifik taleplerle devam eder ve konuk konuşmacı sunumuyla sona erer.",
          program: PROGRAM,
        }),
      );
    }
  },
  (app) => {
    for (const date of DATES) {
      for (const r of app.findRecordsByFilter("events", "date ~ {:d}", "", 0, 0, { d: date })) app.delete(r);
    }
  },
);
