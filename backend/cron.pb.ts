/// <reference path="./pb_data/types.d.ts" />
// https://pocketbase.io/jsvm/

cronAdd("importCsv", "0 9 * * *", () => {
  const logger = $app.logger();

  const impiantiUrl =
    "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv";
  const prezziUrl =
    "https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv";

  const rowSeparator: string = "\n";
  const columnSeparator: string = "|";

  type CsvRow = { [key: string]: string };

  type TipoImpianto = "stradale" | "autostradale";
  type Impianto = {
    id: number;
    gestore: string;
    bandiera: string;
    tipo: TipoImpianto;
    nome: string;
    indirizzo: string;
    comune: string;
    provincia: string;
    lat: number;
    lon: number;
  };

  type TipoCarburante = "benzina" | "gasolio" | "hvo" | "metano" | "gpl";
  type Prezzo = {
    impianto: number;
    descrizione: string;
    tipo: TipoCarburante;
    prezzo: number;
    self: boolean;
    data: Date;
  };

  class CsvNormalizationError extends Error {}

  function parseCsv(
    data: string,
    columnNames: string[],
    normalize: (r: CsvRow) => Impianto | Prezzo,
  ): Array<Impianto | Prezzo> {
    const lines = data.split(rowSeparator);

    const headerLine = lines[1];
    const header: string[] = headerLine.split(columnSeparator);
    for (const f of columnNames) {
      if (!header.includes(f)) {
        throw new Error(
          `missing required field (${f}) from csv header: ${headerLine}`,
        );
      }
    }
    if (header.length !== columnNames.length) {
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
        row[header[i]] = fields[i];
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
        csvNormIntNotNull(d[3]),
        csvNormIntNotNull(d[2]) - 1,
        csvNormIntNotNull(d[1]),
        csvNormIntNotNull(d[4]) - 1,
        csvNormIntNotNull(d[5]),
        csvNormIntNotNull(d[6]),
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

  function csvNormString(s: string): string {
    s = csvStripQuotes(s);

    if (!s) {
      throw new CsvNormalizationError(`value is false: ${s}`);
    }

    return s;
  }

  function normalizeImpianto(row: CsvRow): Impianto {
    const tipo: string = row["Tipo Impianto"].toLowerCase();
    if (tipo !== "stradale" && tipo !== "autostradale") {
      throw new CsvNormalizationError(`invalid type: ${tipo}`);
    }

    const prov = row.Provincia.toUpperCase();
    if (prov.length !== 2) {
      throw new CsvNormalizationError(`invalid province: ${prov}`);
    }

    const lat: number = csvNormFloat(row.Latitudine);
    if (lat < -90 || lat > 90) {
      throw new CsvNormalizationError(`invalid latitude: ${lat}`);
    }

    const lon: number = csvNormFloat(row.Longitudine);
    if (lon <= -180 || lon > 180) {
      throw new CsvNormalizationError(`invalid longitude: ${lat}`);
    }

    return {
      id: csvNormIntNotNull(row.idImpianto),
      gestore: csvNormString(row.Gestore),
      bandiera: csvNormString(row.Bandiera),
      tipo: tipo,
      nome: csvNormString(row["Nome Impianto"]),
      indirizzo: csvNormString(row.Indirizzo),
      comune: csvNormString(row.Comune),
      provincia: prov,
      lat: lat,
      lon: lon,
    };
  }

  function normalizePrezzo(row: CsvRow): Prezzo {
    const prezzo: number = csvNormFloat(row.prezzo);
    if (prezzo <= 0) {
      throw new CsvNormalizationError(`invalid price: ${prezzo}`);
    }

    return {
      impianto: csvNormIntNotNull(row.idImpianto),
      descrizione: csvNormString(row.descCarburante),
      tipo: getTipoCarburante(row.descCarburante),
      prezzo: prezzo,
      self: csvNormBool(row.isSelf),
      data: csvParseDate(row.dtComu),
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

    txDb.newQuery("DELETE FROM prezzi; DELETE FROM impianti;").execute();

    const impianti = parseCsv(
      downloadFile(impiantiUrl),
      [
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
      ],
      normalizeImpianto,
    ) as Impianto[];

    const impiantiIds: { [key: number]: boolean } = {};

    // usando txDb.insert(), non è possibile riutilizzare i prepared statement,
    // cosa invece possibile con le query scritte a mano
    const insertImpianto = txDb
      .newQuery(
        "INSERT INTO impianti (id, gestore, bandiera, tipo, nome, indirizzo, comune, provincia, lat, lon) VALUES ({:id}, {:gestore}, {:bandiera}, {:tipo}, {:nome}, {:indirizzo}, {:comune}, {:provincia}, {:lat}, {:lon});",
      )
      .prepare();
    for (const imp of impianti) {
      if (imp.id in impiantiIds) {
        logger.warn(
          `importCsv(): removing station with duplicated id: ${JSON.stringify(imp)}`,
        );
        continue;
      }
      insertImpianto.bind(imp).execute();
      impiantiIds[imp.id] = true;
    }
    insertImpianto.close();

    const prezzi = parseCsv(
      downloadFile(prezziUrl),
      ["idImpianto", "descCarburante", "prezzo", "isSelf", "dtComu"],
      normalizePrezzo,
    ) as Prezzo[];

    const insertPrezzo = txDb
      .newQuery(
        "INSERT INTO prezzi (id, impianto, descrizione, tipo, prezzo, self, data) VALUES ({:id}, {:impianto}, {:descrizione}, {:tipo}, {:prezzo}, {:self}, {:data});",
      )
      .prepare();
    let i = 0;
    for (const pr of prezzi) {
      if (!(pr.impianto in impiantiIds)) {
        logger.warn(
          `importCsv(): skipping price with non-existent station id: ${JSON.stringify(pr)}`,
        );
        continue;
      }
      (pr as any).id = i;
      insertPrezzo.bind(pr).execute();
      i++;
    }
    insertPrezzo.close();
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
