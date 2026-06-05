import express from "express";

import process from "node:process";

import { importData } from "./importData.js";
import { openDb } from "./dbutils.js";
import { pricesEndpoint } from "./pricesEndpoint.js";

// process.argv[0] is the node executable, not this script
if (process.argv.length != 5) {
  console.error("required arguments: hostname port db_path");
  process.exit(1);
}
const hostname = process.argv[2] as string;
const listenPort = Number(process.argv[3]);
const dbPath = process.argv[4] as string;

// TODO: only run at startup if db does not exist, is empty or is outdated
// TODO: also run this periodically (maybe write extraction times to db)
//await importData(dbPath);

const server = express();
const db = openDb(dbPath);

server.get("/api/v1/prices", (req, res) => {
  return pricesEndpoint(db, req, res);
});

server.listen(listenPort, hostname, () => {
  console.info("server listening");
});
