import express from "express";
import toad from "toad-scheduler";
import { Piscina } from "piscina";

import process from "node:process";

import { openSpatialiteDb } from "./utils.js";
import { createDbIfNotExists } from "./createdb.js";
import { importIfOutdated } from "./importData.js";
import * as apiWorker from "./worker.js";

// process.argv[0] is the node executable, not this script
if (process.argv.length < 5 || process.argv.length > 6) {
  console.error("arguments: listen_hostname port db_path [external_hostname]");
  process.exit(1);
}
const hostname = process.argv[2]!;
const listenPort = Number(process.argv[3]);
const dbPath = process.argv[4]!;
const externalHostname: string | undefined = process.argv[5];

createDbIfNotExists(dbPath);
const db = openSpatialiteDb(dbPath, { readOnly: true });
await importIfOutdated(db, dbPath);

const scheduler = new toad.ToadScheduler();

const dataImportTask = new toad.AsyncTask("data import check", async () => {
  await importIfOutdated(db, dbPath);
});
const dataImportJob = new toad.SimpleIntervalJob(
  { hours: 1, runImmediately: false },
  dataImportTask,
);
scheduler.addSimpleIntervalJob(dataImportJob);

const pool = new Piscina<apiWorker.WorkerInput, apiWorker.WorkerOutput>({
  filename: apiWorker.filename,
  workerData: dbPath,
});

const app = express();
app.get("/api/v1/prices", async (req, res) => {
  const [code, body, err] = await pool.run({ ...req.query });

  if (code >= 500 && code <= 599 && err !== null) {
    console.error(
      `error while handling ${req.method} ${req.originalUrl}: ${err.message}\n${err.stack}`,
    );
  }

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.status(code);
  res.send(body);
});
app.listen(listenPort, hostname, (err?: Error) => {
  if (err !== undefined) {
    console.error(err.message);
    throw err;
  }
  console.info("server started");
});

// prevent railway from putting the service into sleep
// https://docs.railway.com/deployments/serverless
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
