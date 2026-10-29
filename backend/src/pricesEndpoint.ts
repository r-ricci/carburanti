import sqlite from "node:sqlite";

import type {
    PricesQueryArgs,
    PricesResultData,
    PricesResult,
} from "./types.js";
import { readMetadata } from "./utils.js";

const resultsLimit = 100;

class ErrBadReq extends Error {}
class ErrServErr extends Error {}

function validateRequest(requestParams: unknown): PricesQueryArgs {
    const args: PricesQueryArgs = {
        tipoCarburante: null,
        tipoImpianto: null,
        selfService: null,
        lat: null,
        lon: null,
        raggio: null,
        maxAge: null,
    };

    if (typeof requestParams !== "object" || requestParams === null) {
        throw new ErrBadReq("parametri richiesta non validi");
    }

    const allowedKeys = Object.keys(args);

    for (const [k, v] of Object.entries(requestParams ?? {})) {
        if (!allowedKeys.includes(k)) {
            throw new ErrBadReq(`parametro sconosciuto: ${k}`);
        }

        if (typeof v !== "string") {
            throw new ErrServErr(
                `type of value of parameter ${k} not recognized: ${typeof v}`,
            );
        }

        if (v === "") {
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
                if (v.toLowerCase() === "0") {
                    args[k] = 0;
                } else if (v.toLowerCase() === "1") {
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
                throw new ErrServErr(`bug: parametro non gestito: ${k}`);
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

function buildQuery(args: PricesQueryArgs): string {
    let query = `\
SELECT
  descCarburante, tipoCarburante, prezzo, selfService, data,
  gestore, bandiera, tipoImpianto, nomeImpianto, indirizzo, comune, provincia, lat, lon`;

    if (args.lat !== null && args.lon !== null) {
        query +=
            ", Distance(MakePoint(:lat, :lon, 4326), impianti.spatialitePoint, FALSE) AS distanza";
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
            "\nAND PtDistWithin(MakePoint(:lat, :lon, 4326), impianti.spatialitePoint, :raggio, FALSE)";
    }

    if (args.maxAge !== null) {
        query += "\nAND prezzi.data > (unixepoch() - :maxAge)";
    }

    query += "\nORDER BY prezzi.prezzo ASC";
    if (args.lat !== null && args.lon !== null) {
        query += ", distanza ASC";
    }
    query += ", prezzi.data DESC";
    // order by these columns too in order to make self/served merging more robust
    query +=
        ", tipoImpianto, bandiera, nomeImpianto, gestore, tipoCarburante, descCarburante";

    query += `\nLIMIT ${resultsLimit};`;

    return query;
}

export function pricesEndpoint(
    db: sqlite.DatabaseSync,
    query: Record<string, unknown>,
): [number, string, Error | null] {
    try {
        const extractionTime = readMetadata(db, "extractionTime") as number;
        if (extractionTime === undefined) {
            throw new ErrServErr("cannot read extractionTime from database");
        }

        const args = validateRequest(query);

        const prices: PricesResultData[] = db
            .prepare(buildQuery(args), { allowUnknownNamedParameters: true })
            .all(args) as unknown as PricesResultData[];

        // merge prices if self and served cost the same
        // prices have been already sorted by sql
        mergeloop: for (let i = 1; i < prices.length;) {
            for (const [k, v] of Object.entries(prices[i - 1]!)) {
                if (k === "selfService") {
                    continue;
                }
                if (v !== prices[i]![k as keyof (typeof prices)[0]]) {
                    i++;
                    continue mergeloop;
                }
            }

            prices[i - 1]!.selfService = null;
            prices.splice(i, 1);
        }

        const result: PricesResult = {
            metadata: {
                extractionTime: extractionTime,
                limit: resultsLimit,
            },
            prices: prices,
        };

        return [200, JSON.stringify(result), null];
    } catch (err: any) {
        const ret = JSON.stringify({ error: err.message });
        if (err instanceof ErrBadReq) {
            return [400, ret, err];
        }
        return [500, ret, err];
    }
}
