import * as luxon from "luxon";

import sqlite from "node:sqlite";

import {
    openSpatialiteDb,
    lineIterator,
    writeMetadata,
    readMetadata,
} from "./utils.js";
import type { Impianto, Prezzo, TipoCarburante } from "./types.js";

// https://www.mimit.gov.it/it/open-data/elenco-dataset/carburanti-prezzi-praticati-e-anagrafica-degli-impianti
const impiantiUrl =
    "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv";
const prezziUrl = "https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv";

const rowSeparator: string = "\n";
const columnSeparator: string = "|";
const csvTimeZone = new luxon.IANAZone("Europe/Rome");

type CsvRow = { [key: string]: string };
class CsvNormalizationError extends Error {}

type ParseCsvResult = {
    time: luxon.DateTime;
    rows: number;
};

function parseExtractionTime(s: string): luxon.DateTime {
    // the csv files are extracted from the database at 08:00 am
    return luxon.DateTime.fromFormat(s, "'Estrazione del 'yyyy-MM-dd", {
        zone: csvTimeZone,
    }).plus({ hours: 8 });
}

async function parseCsv<T>(
    dataStream: ReadableStreamDefaultReader,
    columnNames: Set<string>,
    normalize: (r: CsvRow) => T,
    insertFunc: (record: T) => void,
): Promise<ParseCsvResult> {
    const lines = new lineIterator(dataStream, rowSeparator);

    const extractionTime = parseExtractionTime((await lines.next()).value);

    const headerLine = await lines.next();
    if (headerLine.done) {
        throw new Error("missing header");
    }

    const header: string[] = headerLine.value.split(columnSeparator);
    for (const f of columnNames) {
        if (!header.includes(f)) {
            throw new Error(
                `missing required field (${f}) from csv header: ${headerLine}`,
            );
        }
    }
    if (header.length !== columnNames.size) {
        console.warn(
            `importData(): header has more fields than expected: ${headerLine}`,
        );
    }

    let nrows = 0;
    for await (let l of lines) {
        // in molte righe in mezzo ai valori ci sono stringhe
        // probabilmente inserite per errore che contengono
        // caratteri uguali al separatore di colonna
        l = l
            .replaceAll(" | gestori.prezzibenzina.it", "")
            .replaceAll(" | BENZINA.IT", "");

        const fields = l.split(columnSeparator);

        if (header.length !== fields.length) {
            console.warn(
                `importData(): skipping line with incorrect number of fields: ${l}`,
            );
            continue;
        }

        const row: CsvRow = {};
        for (let i = 0; i < header.length; i++) {
            // using header[i] as key is safe against protype pollution because
            // we already checked above the validity of the header
            row[header[i]!] = fields[i]!;
        }

        try {
            insertFunc(normalize(row));
        } catch (e: any) {
            console.warn(`importData(): ${e.message}; skipping line: ${l}`);
            continue;
        }

        nrows++;
    }

    return { time: extractionTime, rows: nrows };
}

function normalizeSpaces(s: string): string {
    return s.replaceAll(/\s+/g, " ").trim();
}

function unquoteString(s: string): string {
    const regTrimQuotesSpace = /^\s*(?<quotes>['"`]+)\s*(.*?)\s*\k<quotes>\s*$/;

    const match = s.match(regTrimQuotesSpace);
    if (match !== null) {
        s = match[2]!;
    }

    return normalizeSpaces(s);
}

function startCase(s: string): string {
    let ret = "";

    let prevWasLetter = false;
    for (const c of s.toLowerCase()) {
        const isLetter = c.match(/[a-z]/) !== null;
        ret += isLetter && !prevWasLetter ? c.toUpperCase() : c;
        prevWasLetter = isLetter;
    }

    return ret;
}

function csvNormIntNotNull(s: string): number {
    const n = Number(s);
    if (s === "" || Number.isNaN(n) || !Number.isInteger(n)) {
        throw new CsvNormalizationError(`invalid integer: ${s}`);
    }
    return n;
}

function csvNormFloat(s: string): number {
    const n = Number(s);
    if (s === "" || Number.isNaN(n)) {
        throw new CsvNormalizationError(`invalid float: ${s}`);
    }
    return n;
}

function csvNormBool(s: string): boolean {
    if (s === "0") {
        return false;
    } else if (s === "1") {
        return true;
    }
    throw new CsvNormalizationError(`invalid boolean: ${s}`);
}

function csvParseDate(s: string): number {
    return luxon.DateTime.fromFormat(s, "dd/MM/yyyy HH:mm:ss", {
        zone: csvTimeZone,
    }).toUnixInteger();
}

function getTipoCarburante(desc: string): TipoCarburante {
    const d = desc.toLowerCase();

    if (/hvo/.exec(d)) {
        return "hvo";
    } else if (/gasolio|diesel/.exec(d)) {
        return "gasolio";
    } else if (
        /benzina|super|verde|ottani|^v-power$|^f-?101$|^hiq perform\+$/.exec(d)
    ) {
        return "benzina";
    } else if (/metano/.exec(d)) {
        return "metano";
    } else if (/gpl|gnl|l-gnc/.exec(d)) {
        return "gpl";
    }

    throw new CsvNormalizationError(`unknown type of fuel: ${desc}`);
}

function normalizeAddress(s: string): string {
    s = unquoteString(s);

    // strip italian zip code
    s = s.replaceAll(
        // match five digits preceded by begin of string or space or [-,]
        // and succeeded by end of string or space or [-,]
        /(?<=(^|\s+|[-,]+\s*))\d{5}(?=($|\s+|\s*[-,]+))/g,
        "",
    );

    // trim punctuation at beginning or end
    s = s.replaceAll(/[-,.;:_\s]+/g, (match, offset, s) => {
        // if beginning or end
        if (offset === 0 || s.length - offset === match.length) {
            return "";
        }
        return match;
    });

    // ensure punctuation is not preceded by space and is succeeded by one
    s = s.replaceAll(/\s*([,.;:])(\S)?/g, (_, p1, p2) => {
        if (p2) {
            // the punctuation character is not followed by a space
            return `${p1} ${p2}`;
        }
        return p1;
    });

    s = normalizeSpaces(s);

    s = startCase(s);

    // senza numero civico
    s = s.replaceAll(
        /(?<=^|\s)(s([.\s]+)?n([.\s]+)?c([.\s]+)?)(?=$|\s)/gi,
        "snc",
    );

    // road milestone
    s = s.replaceAll(
        /(?<=^|\s)k(?:[.\s]+)?m(?:[.\s]+)?(\d+)(?:[.,+\s]+(\d+))?(?=$|[\s,.])/gi,
        (_m, p1, p2) => {
            if (p2) {
                return `km ${p1}.${p2}`;
            }
            return `km ${p1}`;
        },
    );

    // strada {statale, regionale, provinciale}
    s = s.replaceAll(
        /(?<=^|\s)s(?:[.\s]+)?([srp])(?:[.\s]+)?(?=$|\d)/gi,
        (_, p1) => {
            return `s${p1} `.toUpperCase();
        },
    );

    return s;
}

function normalizeImpianto(row: CsvRow): Impianto {
    const tipo: string = row["Tipo Impianto"]!.toLowerCase();
    if (tipo !== "stradale" && tipo !== "autostradale") {
        throw new CsvNormalizationError(
            `invalid type: ${row["Tipo Impianto"]}`,
        );
    }

    const prov = row.Provincia!.toUpperCase();
    if (prov.length !== 2) {
        throw new CsvNormalizationError(`invalid province: ${row.Provincia}`);
    }

    const ret: Impianto = {
        id: csvNormIntNotNull(row.idImpianto!),
        gestore: unquoteString(row.Gestore!),
        bandiera: unquoteString(row.Bandiera!),
        tipoImpianto: tipo,
        nomeImpianto: unquoteString(row["Nome Impianto"]!),
        indirizzo: normalizeAddress(row.Indirizzo!),
        comune: startCase(unquoteString(row.Comune!)),
        provincia: prov,
        lat: csvNormFloat(row.Latitudine!),
        lon: csvNormFloat(row.Longitudine!),
    };

    return ret;
}

function normalizePrezzo(row: CsvRow): Prezzo {
    let prezzo = csvNormFloat(row.prezzo!);
    if (prezzo <= 0) {
        throw new CsvNormalizationError(`invalid price: ${row.prezzo}`);
    }
    prezzo = Math.round(prezzo * 1000);

    const desc = unquoteString(row.descCarburante!);
    const self = csvNormBool(row.isSelf!);

    return {
        idImpianto: csvNormIntNotNull(row.idImpianto!),
        descCarburante: desc,
        tipoCarburante: getTipoCarburante(desc),
        prezzo: prezzo,
        self: self,
        servito: !self,
        data: csvParseDate(row.dtComu!),
    };
}

async function urlReader(
    url: string,
): Promise<ReadableStreamDefaultReader<Uint8Array>> {
    const resp = await fetch(url);
    if (!resp.ok) {
        throw new Error(`failed to get '${url}': ${resp.statusText}`);
    }
    if (resp.body === null) {
        throw new Error(`no response body got for '${url}'`);
    }
    return resp.body.getReader();
}

async function doImport(db: sqlite.DatabaseSync): Promise<void> {
    console.log("importData(): started");

    db.exec("BEGIN TRANSACTION;");

    db.exec(`\
DROP TABLE IF EXISTS prezzi;
DROP TABLE IF EXISTS impianti;

CREATE TABLE impianti (
  id               INTEGER PRIMARY KEY,
  gestore          TEXT NOT NULL,
  bandiera         TEXT NOT NULL,
  tipoImpianto     TEXT NOT NULL CHECK (tipoImpianto IN ('stradale', 'autostradale')),
  nomeImpianto     TEXT NOT NULL,
  indirizzo        TEXT NOT NULL,
  comune           TEXT NOT NULL,
  provincia        TEXT NOT NULL,
  lat              REAL NOT NULL,
  lon              REAL NOT NULL,
  spatialitePoint  BLOB NOT NULL GENERATED ALWAYS AS (MakePoint(lat, lon, 4326)) STORED
  --UNIQUE (lat, lon)
) STRICT;

CREATE TABLE prezzi (
  id             INTEGER PRIMARY KEY,
  idImpianto     INTEGER REFERENCES impianti,
  descCarburante TEXT NOT NULL,
  tipoCarburante TEXT NOT NULL CHECK (tipoCarburante IN ('benzina', 'gasolio', 'hvo', 'metano', 'gpl')),
  prezzo         INTEGER NOT NULL,
  self           INTEGER NOT NULL CHECK (self IN (0, 1)),
  servito        INTEGER NOT NULL CHECK (servito IN (0, 1)),
  data           INTEGER NOT NULL,
  UNIQUE (idImpianto, descCarburante, prezzo),
  CHECK (self OR servito)
) STRICT;
CREATE INDEX impiantoindex ON prezzi(idImpianto);`);

    const insertImpiantoStmt = db.prepare(`\
INSERT INTO impianti (
  id, gestore, bandiera, tipoImpianto, nomeImpianto, indirizzo, comune, provincia, lat, lon
) VALUES (
  :id, :gestore, :bandiera, :tipoImpianto, :nomeImpianto, :indirizzo, :comune, :provincia, :lat, :lon
);`);

    const insertPrezzoStmt = db.prepare(`\
INSERT INTO prezzi (
  idImpianto, descCarburante, tipoCarburante, prezzo, self, servito, data
) VALUES (
  :idImpianto, :descCarburante, :tipoCarburante, :prezzo, :self, :servito, :data
);`);
    const checkPrezzoStmt = db.prepare(`\
SELECT id FROM prezzi WHERE
  idImpianto = :idImpianto AND descCarburante = :descCarburante AND prezzo = :prezzo;`);
    const setPrezzoSelfStmt = db.prepare(
        `UPDATE prezzi SET self = 1 WHERE id = :id;`,
    );
    const setPrezzoServitoStmt = db.prepare(
        `UPDATE prezzi SET servito = 1 WHERE id = :id;`,
    );

    console.info("importData(): importing stations");
    const impiantiInfo = await parseCsv(
        await urlReader(impiantiUrl),
        new Set([
            "idImpianto",
            "Gestore",
            "Bandiera",
            "Tipo Impianto",
            "Nome Impianto",
            "Indirizzo",
            "Comune",
            "Provincia",
            "Latitudine",
            "Longitudine",
        ]),
        normalizeImpianto,
        (imp) => {
            insertImpiantoStmt.run(imp);
        },
    );
    console.info(
        `importData(): imported ${impiantiInfo.rows} stations updated to ${impiantiInfo.time}`,
    );

    console.info("importData(): importing prices");
    const prezziInfo = await parseCsv(
        await urlReader(prezziUrl),
        new Set(["idImpianto", "descCarburante", "prezzo", "isSelf", "dtComu"]),
        normalizePrezzo,
        (prezzo) => {
            const pr = {
                ...prezzo,
                self: Number(prezzo.self),
                servito: Number(prezzo.servito),
            };
            try {
                insertPrezzoStmt.run(pr);
            } catch (e: any) {
                if ("errstr" in e && e.errstr === "constraint failed") {
                    const res = checkPrezzoStmt.get({
                        idImpianto: pr.idImpianto,
                        descCarburante: pr.descCarburante,
                        prezzo: pr.prezzo,
                    });
                    if (
                        !res ||
                        res.id === "" ||
                        !Number.isInteger(Number(res.id))
                    ) {
                        throw e;
                    }
                    const id = Number(res.id);
                    if (pr.self) {
                        setPrezzoSelfStmt.run({ id });
                    } else if (pr.servito) {
                        setPrezzoServitoStmt.run({ id });
                    } else {
                        throw e;
                    }
                } else {
                    throw e;
                }
            }
        },
    );
    console.info(
        `importData(): imported ${prezziInfo.rows} prices updated to ${prezziInfo.time}`,
    );

    if (!impiantiInfo.time.equals(prezziInfo.time)) {
        throw new Error(
            `importData(): csv files extraction time mismatch: ${impiantiInfo.time} != ${prezziInfo.time}`,
        );
    }
    writeMetadata(db, "extractionTime", prezziInfo.time.toUnixInteger());

    const childlessStations = db
        .prepare(
            "DELETE FROM impianti WHERE id NOT IN (SELECT idImpianto FROM prezzi);",
        )
        .run().changes;
    if (childlessStations > 0) {
        console.warn(
            `importData(): deleted ${childlessStations} stations without prices`,
        );
    }

    const duplicatedCoords = db
        .prepare(
            `\
SELECT COUNT(DISTINCT imp1.id) AS dups
  FROM impianti AS imp1, impianti AS imp2
  WHERE imp1.id < imp2.id
  AND (imp1.lat, imp1.lon) = (imp2.lat, imp2.lon);`,
        )
        .get()!.dups as number;
    if (duplicatedCoords > 0) {
        console.warn(
            `importData(): found ${duplicatedCoords} stations with non-unique coordinates (duplicates or heavy vehicle variants or using the generic city's coordinates);`,
        );
    }

    console.info("importData(): succeeded");

    db.exec("COMMIT TRANSACTION; VACUUM;");
}

export async function importData(path: string): Promise<void> {
    const db = openSpatialiteDb(path, { readOnly: false });
    try {
        await doImport(db);
    } finally {
        db.close();
    }
}

// every hour, check whether data is older than 24 hours.
// if it is, probe for new extraction time.
// if it's newer than current, re-import
async function importIfOutdated(db: sqlite.DatabaseSync, dbPath: string) {
    const currentExtraction = readMetadata(db, "extractionTime") as
        number | undefined;

    if (currentExtraction !== undefined) {
        const now = Math.floor(new Date().getTime() / 1000);

        if (now - currentExtraction < 24 * 3600) {
            return;
        }

        const lineIter = new lineIterator(
            await urlReader(prezziUrl),
            rowSeparator,
        );
        const newExtraction = parseExtractionTime(
            (await lineIter.next()).value,
        ).toUnixInteger();
        lineIter.return();

        if (newExtraction <= currentExtraction) {
            return;
        }
    }

    await importData(dbPath);
}

export async function importIfOutdatedOrLog(
    db: sqlite.DatabaseSync,
    dbPath: string,
) {
    try {
        await importIfOutdated(db, dbPath);
    } catch (err: any) {
        console.error(err);
    }
}
