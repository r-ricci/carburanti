import express from "express";

import { importData } from "./importData.js";
import { openDb } from "./dbutils.js";
import type { Impianto, Prezzo } from "./carburanti.js";

const listenPort = 8080;
const server = express();

// TODO: also run this periodically
//       maybe write extraction times to db
await importData("./db.sqlite3");

server.get("/api/collections/prezzi/query", (req, res) => {
  res.status(501).end();
});

server.listen(listenPort, () => {
  console.info("server listening");
});
