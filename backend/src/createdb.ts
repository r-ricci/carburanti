import fs from "node:fs";

import { openSpatialiteDb } from "./utils.js";

function initDb(path: string): void {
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
    } finally {
        db.close();
    }
}

export function createDbIfNotExists(path: string): void {
    if (fs.statSync(path, { throwIfNoEntry: false }) !== undefined) {
        return;
    }

    try {
        initDb(path);
    } catch {
        fs.rmSync(path);
    }
}
