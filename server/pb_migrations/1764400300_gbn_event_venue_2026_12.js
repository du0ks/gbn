/// <reference path="../pb_data/types.d.ts" />
/** 12 Aralık 2026 buluşmasının mekânı açıklandı. */
const DATE = "2026-12-12";
const setLocation = (app, location) => {
  for (const r of app.findRecordsByFilter("events", "date ~ {:d}", "", 0, 0, { d: DATE })) {
    r.set("location", location);
    app.save(r);
  }
};
migrate(
  (app) => setLocation(app, "Greenpark Çukurambar"),
  (app) => setLocation(app, "Mekân duyuruda açıklanacak"),
);
