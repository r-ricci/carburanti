import express from "express";
import toad from "toad-scheduler";
import { Piscina } from "piscina";

import process from "node:process";

import { openSpatialiteDb } from "./utils.js";
import { createDbIfNotExists } from "./createdb.js";
import { importIfOutdatedOrLog } from "./importData.js";
import * as apiWorker from "./worker.js";

process.env["NODE_ENV"] = "production";

// use for CORS
const externalUrl = "https://carburanti.r-ricci.it";

// process.argv[0] is the node executable, not this script
if (process.argv.length !== 5) {
    console.error("arguments: listen_hostname port db_path");
    process.exit(1);
}
const hostname = process.argv[2]!;
const listenPort = Number(process.argv[3]);
const dbPath = process.argv[4]!;
const frontendPath = "./public";

createDbIfNotExists(dbPath);
const db = openSpatialiteDb(dbPath, { readOnly: true });
await importIfOutdatedOrLog(db, dbPath);

const scheduler = new toad.ToadScheduler();

const dataImportTask = new toad.AsyncTask("data import check", async () => {
    await importIfOutdatedOrLog(db, dbPath);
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

app.use((_req, res, next) => {
    res.removeHeader("X-Powered-By");
    next();
});

const staticRouter = express.Router();
staticRouter.use(
    express.static(frontendPath, {
        setHeaders: (res, _path) => {
            res.setHeader(
                "Content-Security-Policy",
                "default-src 'self' 'unsafe-inline' https://nominatim.openstreetmap.org/search",
            );
        },
    }),
);
app.use("/", staticRouter);

const apiRouter = express.Router();
apiRouter.get("/v1/prices", async (req, res) => {
    const [code, body, err] = await pool.run({ ...req.query });

    if (code >= 500 && code <= 599 && err !== null) {
        console.error(
            `error while handling ${req.method} ${req.originalUrl}: ${err.message}\n${err.stack}`,
        );
    }

    res.setHeaders(
        new Headers({
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": externalUrl,
            Vary: "Origin",
        }),
    );
    res.status(code);
    res.send(body);
});
apiRouter.use((_req, res) => {
    res.status(404).end();
});
app.use("/api", apiRouter);

// redirect all not found routes to root
// useful if single page app frontend is reloaded without cache
app.use((_req, res) => {
    res.redirect(301, "/");
});

const server = app.listen(listenPort, hostname, (err?: Error) => {
    if (err !== undefined) {
        console.error(err.message);
        throw err;
    }
    console.info("server started");
});
server.keepAliveTimeout = 30 * 1000;
