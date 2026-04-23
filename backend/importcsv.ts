export {};

// "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv"
// "https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv"

async function downloadData(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Response status: ${response.status}`);
  }
  return await response.text();
}

type CsvTable = {
  date: Date;
  header: string[];
  rows: { [key: string]: string | number | null }[];
};

function parseCsv(data: string): CsvTable {

}
