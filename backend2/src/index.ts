import express from "express";

import process from "node:process";
import { statSync } from "node:fs";

import { importData } from "./importData.js";
import { openSpatialiteDb } from "./dbutils.js";
import { pricesEndpoint } from "./pricesEndpoint.js";

// process.argv[0] is the node executable, not this script
if (process.argv.length != 5) {
  console.error("required arguments: hostname port db_path");
  process.exit(1);
}
const hostname = process.argv[2] as string;
const listenPort = Number(process.argv[3]);
const dbPath = process.argv[4] as string;

if (statSync(dbPath, { throwIfNoEntry: false }) === undefined) {
  await importData(dbPath);
}

const db = openSpatialiteDb(dbPath, { readOnly: true });

const server = express();

server.get("/api/v1/prices", (req, res) => {
  return pricesEndpoint(db, req, res);
});

server.listen(listenPort, hostname, () => {
  console.info("server started");
});
