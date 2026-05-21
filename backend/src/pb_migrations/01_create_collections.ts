/// <reference path="../../pb_data/types.d.ts" />

migrate((app) => {
  // generated with the "Export collections" command in the web dashboard
  app.importCollectionsByMarshaledJSON(/* pb_schema.json */, true);
}
