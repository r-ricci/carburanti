import express from "express";
//import toad, { ToadScheduler } from "toad-scheduler";

import process from "node:process";
import fs from "node:fs";

import { importData } from "./importData.js";
import { openSpatialiteDb } from "./utils.js";
import { pricesEndpoint } from "./pricesEndpoint.js";

// process.argv[0] is the node executable, not this script
if (process.argv.length != 5) {
  console.error("required arguments: hostname port db_path");
  process.exit(1);
}
const hostname = process.argv[2] as string;
const listenPort = Number(process.argv[3]);
const dbPath = process.argv[4] as string;

async function initDb(path: string): Promise<void> {
  const db = openSpatialiteDb(path, { readOnly: false });

  try {
    db.exec(`\
BEGIN TRANSACTION;

CREATE TABLE IF NOT EXISTS metadata (
  key   TEXT PRIMARY KEY CHECK (key IN ('lastUpdate')),
  value ANY NOT NULL
) WITHOUT ROWID, STRICT;

--CREATE TABLE IF NOT EXISTS nominatimSearchCache (
--);

SELECT InitSpatialMetadata();

COMMIT TRANSACTION;`);
  } catch (err) {
    db.close();
    fs.rmSync(path);
    throw err;
  }
  db.close();

  await importData(dbPath);
}

if (fs.statSync(dbPath, { throwIfNoEntry: false }) === undefined) {
  await initDb(dbPath);
}

/*
// TODO: in the task function below, check if it's time to run actual function
//       and add comment explaining why check runs so often
// TODO: test
new ToadScheduler().addSimpleIntervalJob(
  new toad.SimpleIntervalJob(
    { minutes: 5 },
    new toad.AsyncTask(
      "importData",
      async () => {
        await importData(dbPath);
      },
      (err: Error) => {
        console.error(`importData() failed: ${err.message}`);
      },
    ),
  ),
);
*/

const db = openSpatialiteDb(dbPath, { readOnly: true });

const server = express();

// TODO (maybe): cleanup (close server and scheduler) when terminating program

server.get("/api/v1/prices", (req, res) => {
  return pricesEndpoint(db, req, res);
});

server.listen(listenPort, hostname, () => {
  console.info("server started");
});
