export {};

async function downloadFile(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Response status: ${response.status}`);
  }
  return await response.text();
}

const rowSeparator: string = "\n";
const columnSeparator: string = "|";

type CsvRow = { [key: string]: string };

function parseCsv(
  data: string,
  columnNames: string[],
  normalize: (r: CsvRow) => Impianto | Prezzo,
): Array<Impianto | Prezzo> {
  const lines = data.split(rowSeparator);

  const header: string[] = lines[1].split(columnSeparator);
  const headerErr = new Error(`unexpected csv header: ${lines[1]}`);
  if (header.length != columnNames.length) {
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

    if (header.length != fields.length) {
      console.warn(`skipping line with incorrect number of fields: ${l}`);
      continue;
    }

    const row: CsvRow = {};
    for (let i = 0; i < header.length; i++) {
      row[header[i]] = fields[i];
    }

    table.push(normalize(row));
  }

  return table;
}

type Impianto = {};
type Prezzo = {};

class CsvNormalizationError extends Error {}

function csvNormIntNotNull(s: any): number {
  const n = Number.parseInt(s);
  if (Number.isNaN(n)) {
    throw new CsvNormalizationError(`invalid integer: ${s}`);
  }
  return n;
}

function normalizeImpianto(row: CsvRow): Impianto {
  return {} as Impianto;
}

function normalizePrezzo(row: CsvRow): Prezzo {
  return {} as Prezzo;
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
