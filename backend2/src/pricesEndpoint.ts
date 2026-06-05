import sqlite from "node:sqlite";
import * as express from "express";

import type {
  Impianto,
  Prezzo,
  TipoCarburante,
  TipoImpianto,
} from "./carburanti.js";

type QueryArgsType = {
  tipoCarburante: TipoCarburante | null;
  tipoImpianto: TipoImpianto | null;
  selfService: 0 | 1 | null;
  lat: number | null;
  lon: number | null;
  raggio: number | null;
  maxAge: number | null;
};

type ResultType = Omit<Prezzo, "idImpianto"> & { impianto: Impianto } & {
  distanza: number;
};

class ErrBadReq extends Error {}
class ErrServErr extends Error {}

function validateRequest(params: typeof express.request.query): QueryArgsType {
  const args: QueryArgsType = {
    tipoCarburante: null,
    tipoImpianto: null,
    selfService: null,
    lat: null,
    lon: null,
    raggio: null,
    maxAge: null,
  };

  for (const [k, v] of Object.entries(params ?? {})) {
    if (typeof v !== "string") {
      throw new ErrServErr(
        `type of value of parameter ${k} not recognized: ${typeof v}`,
      );
    }

    if (v === "" && Object.keys(args).includes(k)) {
      args[k as keyof typeof args] = null;
      continue;
    }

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
        if (v.toLowerCase() === "false") {
          args[k] = 0;
        } else if (v.toLowerCase() === "true") {
          args[k] = 1;
        } else {
          throw new ErrBadReq(`selfService non valido: ${v}`);
        }
        break;

      case "raggio": {
        const n = Number(v);
        if (Number.isNaN(n) || n < 0) {
          throw new ErrBadReq(`raggio non valido: ${v}`);
        }
        args[k] = n;
        break;
      }

      case "lat":
      case "lon": {
        const n = Number(v);
        if (Number.isNaN(n)) {
          throw new ErrBadReq(`${k} non valida: ${v}`);
        }
        args[k] = n;
        break;
      }

      case "maxAge": {
        const n = Number(v);
        if (Number.isNaN(n) || !Number.isInteger(n) || n < 0) {
          throw new ErrBadReq(`maxAge non valida: ${v}`);
        }
        args[k] = n;
        break;
      }

      default:
        throw new ErrBadReq(`parametro sconosciuto: ${k}`);
    }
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
