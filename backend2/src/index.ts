import express from "express";

import { importData } from "./importData.js";
import { openDb } from "./dbutils.js";
import { pricesEndpoint } from "./pricesEndpoint.js";

const listenPort = 8080;
const dbPath = "./db.sqlite3";

// TODO: only run at startup if db does not exist, is empty or is outdated
// TODO: also run this periodically (maybe write extraction times to db)
await importData(dbPath);

const server = express();
const db = openDb(dbPath);

server.get("/api/v1/prices", (req, res) => {
  return pricesEndpoint(db, req, res);
});

server.listen(listenPort, () => {
  console.info("server listening");
});
