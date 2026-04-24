export {};

const rowSeparator: string = "\n";
const columnSeparator: string = "|";

type CsvRow = { [key: string]: string };

type TipoImpianto = "Stradale" | "Autostradale";
type Impianto = {
  idImpianto: number;
  Gestore: string;
  Bandiera: string;
  "Tipo Impianto": TipoImpianto;
  "Nome Impianto": string;
  Indirizzo: string;
  Comune: string;
  Provincia: string;
  Latitudine: number;
  Longitudine: number;
};

type Prezzo = {
  idImpianto: number;
  descCarburante: string;
  prezzo: number;
  isSelf: boolean;
  dtComu: string; // TODO: use Date or Temporal or something else
};

class CsvNormalizationError extends Error {}

function parseCsv(
  data: string,
  columnNames: string[],
  normalize: (r: CsvRow) => Impianto | Prezzo,
): Array<Impianto | Prezzo> {
  const lines = data.split(rowSeparator);

  const header: string[] = lines[1].split(columnSeparator);
  const headerErr = new Error(`unexpected csv header: ${lines[1]}`);
  if (header.length !== columnNames.length) {
    throw headerErr;
  }
  for (const f of header) {
    if (!columnNames.includes(f)) {
      throw headerErr;
    }
  }

  const table: Array<Impianto | Prezzo> = [];
  for (const l of lines.slice(2)) {
    const fields = l.split(columnSeparator);

    if (header.length !== fields.length) {
      console.warn(`skipping line with incorrect number of fields: ${l}`);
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
        console.warn(`${e.message}; skipping line: ${l}`);
        continue;
      }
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

function csvNormTipoImpianto(s: string): TipoImpianto {
  if (s !== "Stradale" && s !== "Autostradale") {
    throw new CsvNormalizationError(`invalid Tipo Impianto: ${s}`);
  }
  return s;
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

function normalizeImpianto(row: CsvRow): Impianto {
  return {
    idImpianto: csvNormIntNotNull(row.idImpianto),
    Gestore: row.Gestore,
    Bandiera: row.Bandiera,
    "Tipo Impianto": csvNormTipoImpianto(row["TipoImpianto"]),
    "Nome Impianto": row["Nome Impianto"],
    Indirizzo: row.Indirizzo,
    Comune: row.Comune,
    Provincia: row.Provincia,
    Latitudine: csvNormFloat(row.Latitudine),
    Longitudine: csvNormFloat(row.Longitudine),
  };
}

function normalizePrezzo(row: CsvRow): Prezzo {
  return {
    idImpianto: csvNormIntNotNull(row.idImpianto),
    descCarburante: row.descCarburante,
    prezzo: csvNormFloat(row.prezzo),
    isSelf: csvNormBool(row.isSelf),
    dtComu: row.dtComu,
  };
}

async function downloadFile(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Response status: ${response.status}`);
  }
  return await response.text();
}

const impianti = parseCsv(
  await downloadFile(
    "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv",
  ),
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

const prezzi = parseCsv(
  await downloadFile(
    "https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv",
  ),
  ["idImpianto", "descCarburante", "prezzo", "isSelf", "dtComu"],
  normalizePrezzo,
) as Prezzo[];

console.log(impianti);
console.log(prezzi);
