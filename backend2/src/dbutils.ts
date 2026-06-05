import sqlite from "node:sqlite";

export function openSpatialiteDb(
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
