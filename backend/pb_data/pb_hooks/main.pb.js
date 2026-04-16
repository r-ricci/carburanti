routerAdd("GET", "/api/distance", (e) => {
  const minlat = e.requestInfo().query["minlat"];
  const maxlat = e.requestInfo().query["maxlat"];
  const minlon = e.requestInfo().query["minlon"];
  const maxlon = e.requestInfo().query["maxlon"];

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

  return e.json(200, result);
});
