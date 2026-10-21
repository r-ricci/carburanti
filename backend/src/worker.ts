import sqlite from "node:sqlite";

import { openSpatialiteDb } from "./utils.js";
import { pricesEndpoint } from "./pricesEndpoint.js";

import { workerData as dbPath } from "piscina";

let db: sqlite.DatabaseSync;

export type WorkerInput = Record<string, unknown>;
export type WorkerOutput = [number, string, Error | null];

export default function workerPricesEndpoint(query: WorkerInput): WorkerOutput {
    if (db === undefined) {
        if (typeof dbPath !== "string") {
            throw new Error(
                "the workerData must be a string containing the database path",
            );
        }
        db = openSpatialiteDb(dbPath, { readOnly: true });
    }
    return pricesEndpoint(db, query);
}

export const filename = import.meta.filename;
