import sqlite from "node:sqlite";
import * as express from "express";

import type {
  Impianto,
  Prezzo,
  TipoCarburante,
  TipoImpianto,
} from "./carburanti.js";

type QueryArgsType = {
  tipoCarburante: TipoCarburante;
  tipoImpianto: TipoImpianto;
  selfService: 0 | 1 | 2;
  lat: number;
  lon: number;
  raggio: number;
  dataMin: number;
};

type ResultType = Omit<Prezzo, "data" | "idImpianto"> & { data: string } & {
  distanza: number;
} & Omit<Impianto, "id">;

export function pricesEndpoint(
  db: sqlite.DatabaseSync,
  req: express.Request,
  res: express.Response,
): void {
  res.status(501).end();
}
