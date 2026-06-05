import sqlite from "node:sqlite";
import * as express from "express";

import type {
  Impianto,
  Prezzo,
  TipoCarburante,
  TipoImpianto,
} from "./carburanti.js";

const defaultMaxPriceAge = 20 * 24 * 60 * 60;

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

class ErrBadReq extends Error {}

function validateRequest(params: any): QueryArgsType {
  const args: QueryArgsType = {
    tipoCarburante: "benzina",
    tipoImpianto: "stradale",
    selfService: 2,
    lat: 42.6,
    lon: 12.7,
    raggio: 20 * 1000,
    dataMin: 0,
  };

  for (const [k, v] of Object.entries(params ?? {})) {
    switch (k) {
      case "tipoCarburante":
        if (
          v !== "benzina" &&
          v !== "gasolio" &&
          v !== "hvo" &&
          v !== "metano" &&
          v !== "gpl"
        ) {
          throw new ErrBadReq(`tipoCarburante non valido: ${v}`);
        }
        args[k] = v;
        break;

      case "tipoImpianto":
        if (v !== "stradale" && v !== "autostradale") {
          throw new ErrBadReq(`tipoImpianto non valido: ${v}`);
        }
        args[k] = v;
        break;

      case "selfService":
        if (v === "0" || v === "1" || v === "2") {
          args[k] = Number(v) as 0 | 1 | 2;
        } else {
          throw new ErrBadReq(`selfService non valido: ${v}`);
        }
        break;

      case "raggio":
        args[k] = Number(v) * 1000;
        if (Number.isNaN(args[k])) {
          throw new ErrBadReq(`raggio non valido: ${v}`);
        }
        break;

      case "lat":
      case "lon":
        args[k] = Number(v);
        if (Number.isNaN(args[k])) {
          throw new ErrBadReq(`${k} non valida: ${v}`);
        }
        break;

      case "dataMin":
        args[k] = Number(v);
        if (Number.isNaN(args[k]) || !Number.isInteger(args[k])) {
          throw new ErrBadReq(`${k} non valida: ${v}`);
        }
        break;

      default:
        throw new ErrBadReq(`parametro sconosciuto: ${k}`);
    }
  }

  if (args.dataMin === 0) {
    args.dataMin = Math.floor(Date.now() * 1000) - defaultMaxPriceAge;
  }

  return args;
}

export function pricesEndpoint(
  db: sqlite.DatabaseSync,
  req: express.Request,
  res: express.Response,
): void {
  res.status(501).end();
}
