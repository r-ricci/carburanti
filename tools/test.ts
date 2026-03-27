export {}

// https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv
// https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv

const req = await fetch("https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv");

const data = await req.text();

const lines = data.split("\n");

for (const l of lines) {
  console.log(l);
}
