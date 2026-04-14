routerAdd("GET", "/hello/{name}", (e) => {
  const name = e.request.pathValue("name");

  const result = arrayOf(
    new DynamicModel({
      xxx: "",
      yyy: 0,
    }),
  );

  $app
    .db()
    .newQuery("SELECT {:name} AS xxx, 3 AS yyy;")
    .bind({ name: name })
    .all(result);

  return e.json(200, result);
});

routerAdd("GET", "/api/hello", (e) => {
  const value = e.requestInfo().query["value"];
  // 400 will be returned if num cannot be converted to number
  const num = e.requestInfo().query["num"];

  const result = arrayOf(
    new DynamicModel({
      id: "",
      value: "",
      num: 0,
    }),
  );

  $app
    .db()
    .newQuery(
      "SELECT id, value, {:num} AS num FROM test WHERE value = {:value};",
    )
    .bind({ num: num, value: value })
    .all(result);

  return e.json(200, result);
});
