import sqlite from "node:sqlite";

export function openDb(
  path: string,
  options?: sqlite.DatabaseSyncOptions,
): sqlite.DatabaseSync {
  const fallbackOpts: sqlite.DatabaseSyncOptions = { readOnly: true };
  const forceOpts: sqlite.DatabaseSyncOptions = {
    allowExtension: true,
    defensive: true,
    enableForeignKeyConstraints: true,
  };

  const db = new sqlite.DatabaseSync(path, {
    ...fallbackOpts,
    ...(options ?? {}),
    ...forceOpts,
  });
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA ignore_check_constraints=OFF;",
  );
  db.loadExtension("mod_spatialite");
  db.enableLoadExtension(false);

  return db;
}

export function initDb(path: string): void {
  const db = openDb(path, { readOnly: false });

  db.exec("BEGIN TRANSACTION;");

  db.exec(`\
DROP TABLE IF EXISTS prezzi;
DROP TABLE IF EXISTS impianti;

CREATE TABLE IF NOT EXISTS impianti (
  id INTEGER PRIMARY KEY,
  gestore TEXT NOT NULL,
  bandiera TEXT NOT NULL,
  tipoImpianto TEXT NOT NULL CHECK (tipoImpianto IN ('stradale', 'autostradale')),
  nomeImpianto TEXT NOT NULL,
  indirizzo TEXT NOT NULL,
  comune TEXT NOT NULL,
  provincia TEXT NOT NULL,
  lat REAL,
  lon REAL,
  UNIQUE (lat, lon)
) STRICT;

CREATE TABLE IF NOT EXISTS prezzi (
  idImpianto INTEGER REFERENCES impianti,
  descCarburante TEXT NOT NULL,
  tipoCarburante TEXT NOT NULL CHECK (tipoCarburante IN ('benzina', 'gasolio', 'hvo', 'metano', 'gpl')),
  prezzo INTEGER NOT NULL,
  selfService INTEGER NOT NULL CHECK (selfService IN (0, 1)),
  data INTEGER NOT NULL,
  PRIMARY KEY (idImpianto, descCarburante, selfService)
) WITHOUT ROWID, STRICT;
CREATE INDEX impiantoindex ON prezzi(idImpianto);`);

  db.exec("COMMIT TRANSACTION;");

  db.close();
}
