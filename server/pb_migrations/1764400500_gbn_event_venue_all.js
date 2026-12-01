/// <reference path="../pb_data/types.d.ts" />
/** Tüm buluşmaların mekânı: Greenpark Çukurambar. */
migrate(
  (app) => {
    for (const r of app.findRecordsByFilter("events", 'location = "Mekân duyuruda açıklanacak"', "", 0, 0)) {
      r.set("location", "Greenpark Çukurambar");
      app.save(r);
    }
  },
  () => {},
);
