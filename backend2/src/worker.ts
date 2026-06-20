import sqlite from "node:sqlite";

import { openSpatialiteDb } from "./utils.js";
import { pricesEndpoint } from "./pricesEndpoint.js";

const dbConnections = new Map<string, sqlite.DatabaseSync>();

export function workerPricesEndpoint({
  dbPath,
  query,
}: {
  dbPath: string;
  query: Record<string, any>;
}): [number, string, Error | null] {
  let db = dbConnections.get(dbPath);
  if (db === undefined) {
    db = openSpatialiteDb(dbPath, { readOnly: true });
    dbConnections.set(dbPath, db);
  }
  return pricesEndpoint(db, query);
}
