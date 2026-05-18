// https://pocketbase.io/jsvm/
/// <reference path="./pb_data/types.d.ts" />

/// <reference path="./carburanti.d.ts" />

cronAdd("importCsv", "0 9 * * *", () => {
  const logger = $app.logger();

  const impiantiUrl =
    "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv";
  const prezziUrl =
    "https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv";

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
      logger.warn(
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
        logger.warn(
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
          logger.warn(`importCsv(): ${e.message}; skipping line: ${l}`);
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

  function downloadFile(url: string): string {
    const response = $http.send({ method: "GET", url: url });
    if (response.statusCode != 200) {
      throw new Error(`Response status: ${response.statusCode}`);
    }
    return response.raw;
  }

  function importCsv(txApp: core.App) {
    const txDb = txApp.db();

    // don't use txDb.truncateTable() because it uses the TRUNCATE sql
    // statement and it does not work with the sqlite driver we use
    // (github.com/mattn/go-sqlite3 + spatialite)
    txDb.newQuery("DELETE FROM prezzi; DELETE FROM impianti;").execute();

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

    const impiantiIds: { [key: number]: undefined } = {};
    let nImpianti = impianti.length;

    for (const imp of impianti) {
      if (imp.id in impiantiIds) {
        logger.warn(
          `importCsv(): removing station with duplicated id: ${JSON.stringify(imp)}`,
        );
        nImpianti--;
        continue;
      }
      txDb.insert("impianti", imp).execute();
      impiantiIds[imp.id] = undefined;
    }

    const prezzi = parseCsv(
      downloadFile(prezziUrl),
      new Set(["idImpianto", "descCarburante", "prezzo", "isSelf", "dtComu"]),
      normalizePrezzo,
    ) as Prezzo[];

    let removedPrices = 0;
    const impiantiConPrezzi: { [key: number]: undefined } = {};
    let nImpiantiConPrezzi = 0;

    for (const pr of prezzi) {
      if (!(pr.idImpianto in impiantiIds)) {
        removedPrices++;
        continue;
      }

      txDb.insert("prezzi", pr).execute();

      if (!(pr.idImpianto in impiantiConPrezzi)) {
        impiantiConPrezzi[pr.idImpianto] = undefined;
        nImpiantiConPrezzi++;
      }
    }

    if (removedPrices > 0) {
      logger.warn(`importCsv(): removed ${removedPrices} orphan prices`);
    }

    const impiantiVuoti = nImpianti - nImpiantiConPrezzi;
    if (impiantiVuoti > 0) {
      logger.warn(
        `importCsv(): found ${impiantiVuoti} stations without prices`,
      );
    }

    logger.info("importCsv(): populating spatialite points");
    txDb.newQuery("SELECT InitSpatialMetadata();").execute();
    txDb
      .newQuery(
        "UPDATE impianti SET spatialite_point = MakePoint(lat, lon, 4326);",
      )
      .execute();
  }

  $app.runInTransaction((txApp) => {
    logger.info("importCsv() started");
    const start: any = new Date();
    try {
      importCsv(txApp);
      logger.info(`importCsv() succeeded`);
    } catch (e) {
      logger.error(`importCsv() failed: ${e}`);
      throw e;
    } finally {
      const end: any = new Date();
      logger.info(`importCsv() took ${(end - start) / 1000} seconds`);
    }
  });
});
