import express from "express";
import toad from "toad-scheduler";

import process from "node:process";
import fs from "node:fs";

import { importData, probeExtractionTime } from "./importData.js";
import { openSpatialiteDb, readMetadata } from "./utils.js";
import { pricesEndpoint } from "./pricesEndpoint.js";

// process.argv[0] is the node executable, not this script
if (process.argv.length < 5 || process.argv.length > 6) {
  console.error("arguments: listen_hostname port db_path [external_hostname]");
  process.exit(1);
}
const hostname = process.argv[2] as string;
const listenPort = Number(process.argv[3]);
const dbPath = process.argv[4] as string;
const externalHostname: string | undefined = process.argv[5];

async function initDb(path: string): Promise<void> {
  const db = openSpatialiteDb(path, { readOnly: false });

  try {
    db.exec(`\
BEGIN TRANSACTION;

CREATE TABLE IF NOT EXISTS metadata (
  key   TEXT PRIMARY KEY CHECK (key IN ('extractionTime')),
  value ANY NOT NULL
) WITHOUT ROWID, STRICT;

--CREATE TABLE IF NOT EXISTS nominatimSearchCache (
--);

SELECT InitSpatialMetadata();

COMMIT TRANSACTION;`);

    db.close();
  } catch (err) {
    db.close();
    fs.rmSync(path);
    throw err;
  }
}

if (fs.statSync(dbPath, { throwIfNoEntry: false }) === undefined) {
  await initDb(dbPath);
}

const db = openSpatialiteDb(dbPath, { readOnly: true });

const scheduler = new toad.ToadScheduler();

// every hour, check whether data is older than 24 hours.
// if it is, probe for new extraction time.
// if it's newer than current, re-import
const dataImportTask = new toad.AsyncTask("data import check", async () => {
  const currentExtraction = readMetadata(db, "extractionTime") as
    | number
    | undefined;

  if (currentExtraction !== undefined) {
    const now = Math.floor(new Date().getTime() / 1000);

    if (now - currentExtraction < 24 * 3600) {
      return;
    }

    const newExtraction = (await probeExtractionTime()).toUnixInteger();

    if (newExtraction <= currentExtraction) {
      return;
    }
  }

  await importData(dbPath);
});
const dataImportJob = new toad.SimpleIntervalJob(
  { hours: 1, runImmediately: true },
  dataImportTask,
);
scheduler.addSimpleIntervalJob(dataImportJob);

const app = express();
app.get("/api/v1/prices", (req, res) => {
  return pricesEndpoint(db, req, res);
});
app.listen(listenPort, hostname, (err?: Error) => {
  if (err !== undefined) {
    console.error(err.message);
    throw err;
  }
  console.info("server started");
});

/*
 * prevent railway from putting the service into sleep
 * https://docs.railway.com/deployments/serverless
 */
if (externalHostname !== undefined) {
  const pingTask = new toad.AsyncTask("self ping", async () => {
    await fetch(`https://${externalHostname}/`, { method: "HEAD" });
  });
  const pingJob = new toad.SimpleIntervalJob(
    { minutes: 5, runImmediately: true },
    pingTask,
  );
  scheduler.addSimpleIntervalJob(pingJob);
}
