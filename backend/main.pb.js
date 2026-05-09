// https://pocketbase.io/jsvm/

routerAdd("GET", "/api/distance", (e) => {
  let minlat = Number.parseFloat(e.requestInfo().query["minlat"]);
  let maxlat = Number.parseFloat(e.requestInfo().query["maxlat"]);
  let minlon = Number.parseFloat(e.requestInfo().query["minlon"]);
  let maxlon = Number.parseFloat(e.requestInfo().query["maxlon"]);

  if (Number.isNaN(minlat)) {
    minlat = -90;
  }
  if (Number.isNaN(maxlat)) {
    maxlat = 90;
  }
  if (Number.isNaN(minlon)) {
    minlon = -180;
  }
  if (Number.isNaN(maxlon)) {
    maxlon = 180;
  }

  const result = arrayOf(
    new DynamicModel({
      id: 0,
    }),
  );

  $app
    .db()
    .newQuery(
      "SELECT id FROM impianti WHERE lat >= {:minlat} AND lat <= {:maxlat} AND lon >= {:minlon} AND lon <= {:maxlon};",
    )
    .bind({ minlat: minlat, maxlat: maxlat, minlon: minlon, maxlon: maxlon })
    .all(result);

  return e.json(200, { impianti: result });
});
