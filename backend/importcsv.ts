export {};

// "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv"
// "https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv"

async function downloadFile(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Response status: ${response.status}`);
  }
  return await response.text();
}

type CsvHeader = { [key: string]: ((s: string) => any) };
type CsvRow = { [key: string]: string | number | boolean | null };
type CsvTable = CsvRow[];

const rowSeparator: string = "\n";
const columnSeparator: string = "|";

function parseCsv(data: string, expectedHeader: CsvHeader): CsvTable {
  const lines = data.split(rowSeparator);

  const header: string[] = lines[1].split(columnSeparator);
  const headerErr = new Error(`unexpected csv header: ${lines[1]}`);
  if (header.length != expectedHeader.keys().length) {
    throw headerErr;
  }
  for (const f of header) {
    if (!(f in expectedHeader)) {
      throw headerErr;
    }
  }

  const table: CsvTable = [];
  for (const l of lines.slice(2)) {
    const fields = l.split(columnSeparator);

    if (header.length != fields.length) {
      console.warn(`line has incorrect number of fields: ${l}`);
      continue;
    }

    const row: CsvRow = {};
    for (let i = 0; i < header.length; i++) {
      let value = expectedHeader[header[i]](fields[i]);
      if (value === "") {
        value = 
      }
      row[header[i]] = value;
    }

    table.push(row);
  }

  return table;
}

// return null if Number.parseInt() return NaN
function csvParseInt(s: string): number {
  
}

// exception if null
//function csvParseId

const impianti = parseCsv(
  await downloadFile(
    "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv",
  ),
  {
    idimpianto: Number,
    Gestore: String,
    Bandiera: String,
    "Tipo Impianto":
  }
);

const prezzi = parseCsv(
  await downloadFile(
    "https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv",
  ),
);
