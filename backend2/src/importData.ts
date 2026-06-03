import sqlite from "node:sqlite";

import { openDb } from "./dbutils.js";
import type { Impianto, Prezzo, TipoCarburante } from "./carburanti.js";

const impiantiUrl = "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv";
const prezziUrl = "https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv";

const rowSeparator: string = "\n";
const columnSeparator: string = "|";

type CsvRow = { [key: string]: string };
class CsvNormalizationError extends Error {}

function parseCsv(
  data: string,
  columnNames: Set<string>,
  normalize: (r: CsvRow) => Impianto | Prezzo,
): Array<Impianto | Prezzo> {
    const lines = data.split(rowSeparator);

    // la prima riga contiene la data; l'header è la seconda riga
    if (lines.length < 2) {
      throw new Error("missing header");
    }

    const headerLine = lines[1] as string;
    const header: string[] = headerLine.split(columnSeparator);
    for (const f of columnNames) {
      if (!header.includes(f)) {
        throw new Error(
          `missing required field (${f}) from csv header: ${headerLine}`,
        );
      }
    }
    if (header.length !== columnNames.size) {
      console.warn(
        `importCsv(): header has more fields than expected: ${headerLine}`,
      );
    }

    const table: Array<Impianto | Prezzo> = [];
    for (let l of lines.slice(2)) {
      // in molte righe in mezzo ai valori ci sono stringhe
      // probabilmente inserite per errore che contengono
      // caratteri uguali al separatore di colonna
      l = l
      .replaceAll(" | gestori.prezzibenzina.it", "")
      .replaceAll(" | BENZINA.IT", "");

      const fields = l.split(columnSeparator);

      if (header.length !== fields.length) {
        console.warn(
          `importCsv(): skipping line with incorrect number of fields: ${l}`,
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
        table.push(normalize(row));
      } catch (e) {
        if (e instanceof CsvNormalizationError) {
          console.warn(`importCsv(): ${e.message}; skipping line: ${l}`);
          continue;
        }
        throw e;
      }
    }

    return table;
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
    const n = Number.parseInt(s);
    if (Number.isNaN(n)) {
      throw new CsvNormalizationError(`invalid integer: ${s}`);
    }
    return n;
  }

  function csvNormFloat(s: string): number {
    const n = Number.parseFloat(s);
    if (Number.isNaN(n)) {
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
    } else if (
      /benzina|super|verde|^v-power$|^f-?101$|^hiq perform\+$/.exec(d)
    ) {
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

    const lat: number = csvNormFloat(row.Latitudine as string);
    if (lat < -90 || lat > 90 || !lat) {
      throw new CsvNormalizationError(`invalid latitude: ${lat}`);
    }

    const lon: number = csvNormFloat(row.Longitudine as string);
    if (lon <= -180 || lon > 180 || !lon) {
      throw new CsvNormalizationError(`invalid longitude: ${lat}`);
    }

    if (!row.Bandiera) {
      throw new CsvNormalizationError("emtpy flag");
    }

    const ret: Impianto = {
      id: csvNormIntNotNull(row.idImpianto as string),
      gestore: row.Gestore as string,
      bandiera: row.Bandiera,
      tipoImpianto: tipo,
      nomeImpianto: row["Nome Impianto"] as string,
      indirizzo: row.Indirizzo as string,
      comune: row.Comune as string,
      provincia: row.Provincia as string,
      lat: lat,
      lon: lon,
    };

    return ret;
  }

  function normalizePrezzo(row: CsvRow): Prezzo {
    const prezzo: number = csvNormFloat(row.prezzo as string);
    if (prezzo <= 0) {
      throw new CsvNormalizationError(`invalid price: ${prezzo}`);
    }

    return {
      idImpianto: csvNormIntNotNull(row.idImpianto as string),
      descCarburante: row.descCarburante as string,
      tipoCarburante: getTipoCarburante(row.descCarburante as string),
      prezzo: prezzo,
      selfService: csvNormBool(row.isSelf as string),
      data: csvParseDate(row.dtComu as string),
    };
  }

  // https://developer.mozilla.org/en-US/docs/Web/API/Streams_API/Using_readable_streams#consuming_a_fetch_as_a_stream
  function downloadFile(url: string): string {
    const a = fetch(url).then((resp) => { return resp.body?.getReader() })

    if (response.statusCode != 200) {
      throw new Error(`Response status: ${response.statusCode}`);
    }
    return response.raw;
  }

  export function importData(path: string): void {
    const db = openDb(path, { readOnly: false });

    console.log("importData() started");
    const startTime: any = new Date();

    db.exec("BEGIN TRANSACTION;");

    db.exec(`\
            DROP TABLE IF EXISTS prezzi;
    DROP TABLE IF EXISTS impianti;

    CREATE TABLE impianti (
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

    CREATE TABLE prezzi (
      idImpianto INTEGER REFERENCES impianti,
      descCarburante TEXT NOT NULL,
      tipoCarburante TEXT NOT NULL CHECK (tipoCarburante IN ('benzina', 'gasolio', 'hvo', 'metano', 'gpl')),
      prezzo INTEGER NOT NULL,
      selfService INTEGER NOT NULL CHECK (selfService IN (0, 1)),
      data INTEGER NOT NULL,
      PRIMARY KEY (idImpianto, descCarburante, selfService)
    ) WITHOUT ROWID, STRICT;
    CREATE INDEX impiantoindex ON prezzi(idImpianto);`);

    const impianti = parseCsv(
      downloadFile(impiantiUrl),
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
    ) as Impianto[];

    const impiantiIds: Set<number> = new Set();
    let nImpianti = impianti.length;

    for (const imp of impianti) {
      if (impiantiIds.has(imp.id)) {
        console.warn(
          `importCsv(): removing station with duplicated id: ${JSON.stringify(imp)}`,
        );
        nImpianti--;
        continue;
      }
      txDb.insert("impianti", imp).execute();
      impiantiIds.add(imp.id);
    }

    const prezzi = parseCsv(
      downloadFile(prezziUrl),
      new Set(["idImpianto", "descCarburante", "prezzo", "isSelf", "dtComu"]),
      normalizePrezzo,
    ) as Prezzo[];

    let removedPrices = 0;
    const impiantiConPrezzi: Set<number> = new Set();
    let nImpiantiConPrezzi = 0;

    for (const pr of prezzi) {
      if (!impiantiIds.has(pr.idImpianto)) {
        removedPrices++;
        continue;
      }

      txDb.insert("prezzi", pr).execute();

      if (!impiantiConPrezzi.has(pr.idImpianto)) {
        impiantiConPrezzi.add(pr.idImpianto);
        nImpiantiConPrezzi++;
      }
    }

    if (removedPrices > 0) {
      console.warn(`importCsv(): removed ${removedPrices} orphan prices`);
    }

    const impiantiVuoti = nImpianti - nImpiantiConPrezzi;
    if (impiantiVuoti > 0) {
      console.warn(
        `importCsv(): found ${impiantiVuoti} stations without prices`,
      );
    }

    console.info("importCsv(): populating spatialite points");
    txDb.newQuery("SELECT InitSpatialMetadata();").execute();
    txDb
    .newQuery(
      "UPDATE impianti SET spatialite_point = MakePoint(lat, lon, 4326);",
    )
    .execute();

    const endTime: any = new Date();
    console.info(
      `importCsv() succeeded in ${(endTime - startTime) / 1000} seconds`,
    );
  }

  db.exec("COMMIT TRANSACTION;");

  db.close();
}
