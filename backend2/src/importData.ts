import { openDb } from "./dbutils.js";
import type { Impianto, Prezzo, TipoCarburante } from "./carburanti.js";

// TODO: no null coords; use nominatim

const impiantiUrl =
  "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv";
const prezziUrl = "https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv";

const rowSeparator: string = "\n";
const columnSeparator: string = "|";

const unixNow = dateToUnix(new Date());
const maxPriceAge = 20 * 24 * 60 * 60;

type CsvRow = { [key: string]: string };
class CsvNormalizationError extends Error {}

class lineIterator {
  reader: ReadableStreamDefaultReader<Uint8Array>;
  delimiter: string;
  private readerDone: boolean = false;
  private lines: string[] = [];
  private partial: string = "";
  private decoder: TextDecoder;

  constructor(reader: typeof this.reader, delimiter: typeof this.delimiter) {
    this.reader = reader;
    this.delimiter = delimiter;
    this.decoder = new TextDecoder("utf-8", { fatal: true });
  }

  private async cleanup(): Promise<void> {
    await this.reader.cancel();
    await this.reader.closed;
  }

  async next(_?: any): Promise<IteratorResult<string>> {
    for (;;) {
      // if there's a line available, return it
      if (this.lines.length > 0) {
        return { done: false, value: this.lines.shift() as string };
      }

      // no line is available, try to read more data
      if (!this.readerDone) {
        const readResult = await this.reader.read();
        if (readResult.done) {
          this.readerDone = true;
        }
        this.partial += this.decoder.decode(readResult.value, {
          stream: !this.readerDone,
        });
      } else {
        // no line and no new data available, iteration stops
        break;
      }

      this.lines = this.partial.split(this.delimiter);
      this.partial = this.lines.pop() ?? "";

      // it is not guaranteed that we have a line now
      // (the new data might not contain the delimiter),
      // so restart the loop to check if there's a line or get more data
    }

    // return the current partial as the last line,
    // but only the first time. subsequent calls return ""

    if (this.partial) {
      await this.cleanup();
      const ret = this.partial;
      this.partial = "";
      return { done: false, value: ret };
    }

    return { done: true, value: "" };
  }

  async return(_?: any): Promise<IteratorReturnResult<string>> {
    await this.cleanup();
    return { done: true, value: "" };
  }

  [Symbol.asyncIterator]() {
    return this;
  }
}

async function parseCsv<T>(
  dataStream: ReadableStreamDefaultReader,
  columnNames: Set<string>,
  normalize: (r: CsvRow) => T,
  insertFunc: (record: T) => void,
): Promise<void> {
  const lines = new lineIterator(dataStream, rowSeparator);

  // discard date line
  await lines.next();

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
      // using header[i] as key is safe because
      // we already checked above the validity of the header
      row[header[i] as string] = csvStripQuotes(fields[i] as string);
    }

    try {
      insertFunc(normalize(row));
    } catch (e: any) {
      console.warn(`importData(): ${e.message}; skipping line: ${l}`);
      continue;
    }
  }
}

function dateToUnix(d: Date) {
  return Math.floor(d.getTime() / 1000);
}

function csvStripQuotes(s: string): string {
  if (s.length < 2) {
    return s;
  }
  for (const q of ['"', "'", "`"]) {
    if (s.startsWith(q) && s.endsWith(q)) {
      const ret = s.slice(1, -1);
      if (!ret.includes(q)) {
        return ret;
      }
    }
  }
  return s;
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

// TODO: use external library? moment?
/* BUG: `new Date()` usa sempre il fuso orario del computer, non è possibile specificarne uno diverso.
 *  il file csv non specifica il fuso orario, usa quello italiano in quella data (UTC+1 d'inverno, UTC+2 d'estate).
 *  per ottenere valori corretti, questo programma deve essere eseguito su un computer con fuso orario italiano */
function csvParseDate(s: string): Date {
  // DD/MM/YYYY HH:mm:SS
  const reg: RegExp =
    /^([0-9]{2})\/([0-9]{2})\/([0-9]{4}) ([0-9]{2}):([0-9]{2}):([0-9]{2})$/;
  const d = reg.exec(s);

  if (d === null) {
    throw new CsvNormalizationError(`invalid date: ${s}`);
  }

  try {
    return new Date(
      csvNormIntNotNull(d[3] as string),
      csvNormIntNotNull(d[2] as string) - 1,
      csvNormIntNotNull(d[1] as string),
      csvNormIntNotNull(d[4] as string) - 1,
      csvNormIntNotNull(d[5] as string),
      csvNormIntNotNull(d[6] as string),
    );
  } catch (e: any) {
    throw new CsvNormalizationError(
      `can't convert string to Date: ${e.message}`,
    );
  }
}

function getTipoCarburante(desc: string): TipoCarburante {
  const d = desc.toLowerCase();

  if (/hvo/.exec(d)) {
    return "hvo";
  } else if (/gasolio|diesel/.exec(d)) {
    return "gasolio";
  } else if (/benzina|super|verde|^v-power$|^f-?101$|^hiq perform\+$/.exec(d)) {
    return "benzina";
  } else if (/metano/.exec(d)) {
    return "metano";
  } else if (/gpl|gnl|l-gnc/.exec(d)) {
    return "gpl";
  }

  throw new CsvNormalizationError(`unknown type of fuel: ${desc}`);
}

function normalizeImpianto(row: CsvRow): Impianto {
  const tipo: string = (row["Tipo Impianto"] as string).toLowerCase();
  if (tipo !== "stradale" && tipo !== "autostradale") {
    throw new CsvNormalizationError(`invalid type: ${tipo}`);
  }

  const ret: Impianto = {
    id: csvNormIntNotNull(row.idImpianto as string),
    gestore: row.Gestore as string,
    bandiera: row.Bandiera as string,
    tipoImpianto: tipo,
    nomeImpianto: row["Nome Impianto"] as string,
    indirizzo: row.Indirizzo as string,
    comune: row.Comune as string,
    provincia: row.Provincia as string,
    lat: csvNormFloat(row.Latitudine as string),
    lon: csvNormFloat(row.Longitudine as string),
  };

  return ret;
}

function normalizePrezzo(row: CsvRow): Prezzo {
  const prezzo = csvNormFloat(row.prezzo as string);
  if (prezzo <= 0) {
    throw new CsvNormalizationError(`invalid price: ${row.prezzo}`);
  }

  const data = csvParseDate(row.dtComu as string);
  if (unixNow - dateToUnix(data) > maxPriceAge) {
    throw new Error(`price date is too old: ${data}`);
  }

  return {
    idImpianto: csvNormIntNotNull(row.idImpianto as string),
    descCarburante: row.descCarburante as string,
    tipoCarburante: getTipoCarburante(row.descCarburante as string),
    prezzo: prezzo,
    selfService: csvNormBool(row.isSelf as string),
    data: data,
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

export async function importData(path: string): Promise<void> {
  const db = openDb(path, { readOnly: false });

  console.log("importData() started");
  const startTime: any = new Date();

  db.exec("BEGIN TRANSACTION;");

  db.exec(`\
DROP TABLE IF EXISTS prezzi;
DROP TABLE IF EXISTS impianti;

CREATE TABLE impianti (
  id INTEGER PRIMARY KEY,
  gestore          TEXT NOT NULL,
  bandiera         TEXT NOT NULL,
  tipoImpianto     TEXT NOT NULL CHECK (tipoImpianto IN ('stradale', 'autostradale')),
  nomeImpianto     TEXT NOT NULL,
  indirizzo        TEXT NOT NULL,
  comune           TEXT NOT NULL,
  provincia        TEXT NOT NULL,
  lat              REAL NOT NULL,
  lon              REAL NOT NULL,
  spatialite_point BLOB
  --UNIQUE (lat, lon)
) STRICT;

CREATE TABLE prezzi (
  idImpianto     INTEGER REFERENCES impianti,
  descCarburante TEXT NOT NULL,
  tipoCarburante TEXT NOT NULL CHECK (tipoCarburante IN ('benzina', 'gasolio', 'hvo', 'metano', 'gpl')),
  prezzo         INTEGER NOT NULL, --millieuro
  selfService    INTEGER NOT NULL CHECK (selfService IN (0, 1)),
  data           INTEGER NOT NULL, --unix time, in seconds
  PRIMARY KEY (idImpianto, descCarburante, selfService)
) WITHOUT ROWID, STRICT;
CREATE INDEX impiantoindex ON prezzi(idImpianto);`);

  const insertImpiantoStmt = db.prepare(`\
INSERT INTO impianti (
  id, gestore, bandiera, tipoImpianto, nomeImpianto, indirizzo, comune, provincia, lat, lon
) VALUES (
  :id, :gestore, :bandiera, :tipoImpianto, :nomeImpianto, :indirizzo, :comune, :provincia, :lat, :lon
);`);

  const insertPrezzoStmt = db.prepare(`\
INSERT INTO prezzi (
  idImpianto, descCarburante, tipoCarburante, prezzo, selfService, data
) VALUES (
  :idImpianto, :descCarburante, :tipoCarburante, :prezzo, :selfService, :data
);`);

  console.info("importData(): importing stations");
  await parseCsv(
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

  console.info("importData(): importing prices");
  await parseCsv(
    await urlReader(prezziUrl),
    new Set(["idImpianto", "descCarburante", "prezzo", "isSelf", "dtComu"]),
    normalizePrezzo,
    (pr) => {
      insertPrezzoStmt.run({
        ...pr,
        prezzo: Math.round(pr.prezzo * 1000),
        selfService: Number(pr.selfService),
        data: dateToUnix(pr.data),
      });
    },
  );

  const childlessStations = db
    .prepare(
      "DELETE FROM impianti WHERE id NOT IN (SELECT idImpianto FROM prezzi);",
    )
    .run().changes;
  if (childlessStations > 0) {
    console.info(
      `importData(): deleted ${childlessStations} stations without prices`,
    );
  }

  // TODO: fix sql
  //    select count(distinct imp2.id) from impianti as imp1, impianti as imp2 where imp1.id < imp2.id and imp1.lat = imp2.lat and imp1.lon = imp2.lon;
  const duplicatedStations = db
    .prepare(
      `\
SELECT COUNT(*) AS dups
  FROM impianti AS imp1, impianti AS imp2
  WHERE imp1.id < imp2.id
  AND (imp1.lat, imp1.lon) = (imp2.lat, imp2.lon);`,
    )
    .get()?.dups as number;
  if (duplicatedStations > 0) {
    console.warn(
      `importData(): found ${duplicatedStations} stations with duplicated coordinates;`,
    );
  }

  console.info("importData(): populating spatialite points");
  db.exec(
    "SELECT InitSpatialMetadata(); UPDATE impianti SET spatialite_point = MakePoint(lat, lon, 4326);",
  );

  const endTime: any = new Date();
  console.info(
    `importData() succeeded in ${(endTime - startTime) / 1000} seconds`,
  );

  db.exec("COMMIT TRANSACTION; VACUUM;");
  db.close();
}
