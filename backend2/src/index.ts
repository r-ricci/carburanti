import express from "express";

import { importData } from "./importData.js";
import { openDb } from "./dbutils.js";
import type { Impianto, Prezzo } from "./carburanti.js";

const listenPort = 8080;
const dbPath = "./db.sqlite3";

const server = express();
const db = openDb(dbPath);

// TODO: also run this periodically
//       maybe write extraction times to db
await importData(dbPath);

server.get("/api/collections/prezzi/query", (req, res) => {
  res.status(501).end();
});

server.listen(listenPort, () => {
  console.info("server listening");
});
