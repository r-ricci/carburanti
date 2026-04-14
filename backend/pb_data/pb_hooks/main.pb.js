routerAdd("GET", "/hello/{name}", (e) => {
  let name = e.request.pathValue("name");

  const result = arrayOf(new DynamicModel({
    "xxx": "",
  }));

  $app.db()
    .newQuery("SELECT {:name} AS xxx;")
    .bind({ "name": name })
    .all(result);

  return e.json(200, result);
})
