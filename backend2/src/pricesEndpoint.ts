import * as express from "express";

import sqlite from "node:sqlite";

import type { TipoCarburante, TipoImpianto } from "./carburanti.js";

type QueryArgsType = {
  tipoCarburante: TipoCarburante | null;
  tipoImpianto: TipoImpianto | null;
  selfService: 0 | 1 | null;
  lat: number | null;
  lon: number | null;
  raggio: number | null;
  maxAge: number | null;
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

  if (
    (args.lat !== null && args.lon === null) ||
    (args.lat === null && args.lon !== null)
  ) {
    throw new ErrBadReq(
      "tutte o nessuna tra lat e lon devono essere specificate",
    );
  }

  if (args.raggio !== null) {
    if (args.lat === null || args.lon === null) {
      throw new ErrBadReq(
        "se raggio è specifiato, devono esserlo anche lat e lon",
      );
    }
  }

  return args;
}

function buildQuery(args: QueryArgsType): string {
  let query = `\
SELECT
  descCarburante, tipoCarburante, prezzo, selfService, data,
  gestore, bandiera, tipoImpianto, nomeImpianto, indirizzo, comune, provincia, lat, lon`;

  if (args.lat !== null && args.lon !== null) {
    query +=
      ", Distance((SELECT MakePoint(:lat, :lon, 4326)), impianti.spatialite_point) AS distanza";
  }

  query += "\nFROM prezzi, impianti WHERE prezzi.idImpianto = impianti.id";

  if (args.tipoCarburante !== null) {
    query += "\nAND prezzi.tipoCarburante = :tipoCarburante";
  }

  if (args.tipoImpianto !== null) {
    query += "\nAND impianti.tipoImpianto = :tipoImpianto";
  }

  if (args.selfService !== null) {
    query += "\nAND prezzi.selfService = :selfService";
  }

  if (args.raggio !== null) {
    query +=
      "\nAND PtDistWithin((SELECT MakePoint(:lat, :lon, 4326)), impianti.spatialite_point, :raggio, TRUE)";
  }

  if (args.maxAge !== null) {
    query += "\nAND prezzi.data > (unixepoch() - :maxAge)";
  }

  query += "\nORDER BY prezzi.prezzo ASC";
  if (args.lat !== null && args.lon !== null) {
    query += ", distanza ASC";
  }

  query += "\nLIMIT 100;";

  return query;
}

export function pricesEndpoint(
  db: sqlite.DatabaseSync,
  req: express.Request,
  res: express.Response,
): void {
  try {
    const args = validateRequest(req.query);
    const results = db
      .prepare(buildQuery(args), {
        allowBareNamedParameters: false,
        allowUnknownNamedParameters: true,
      })
      .iterate(args);
    try {
      res.setHeader("Content-Type", "application/json");
      res.write('{"data":[');
      let comma = false;
      for (const row of results) {
        if (comma) {
          res.write(",");
        } else {
          comma = true;
        }
        res.write(JSON.stringify(row));
      }
      res.write("]}");
    } finally {
      if (results.return !== undefined) {
        results.return();
      }
    }

    res.end();
    return;
  } catch (err: any) {
    if (err instanceof ErrBadReq) {
      res.status(400);
    } else {
      console.error(
        `error while handling ${req.method} ${req.originalUrl}: ${err.message}\n${err.stack}`,
      );
      res.status(500);
    }
    res.json({ errore: err.message });
    return;
  }
}
