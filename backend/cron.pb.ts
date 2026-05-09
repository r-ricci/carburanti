// https://pocketbase.io/jsvm/modules/_http.html
declare var $http: any;

// https://pocketbase.io/jsvm/modules/http.html (streaming)
//declare var http: any;

// https://pocketbase.io/jsvm/functions/cronAdd.html
declare function cronAdd(id: string, cronExpr: string, handler: () => void): void;

function importcsv(): void {
  const resp = $http.send({
    method: "GET",
    url: "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv",
  });

  if (resp.statusCode != 200) {
    throw new Error(`request failed: ${resp.statusCode}`)
  }

  console.log(resp.raw);
}

cronAdd("importcsv", "0 9 * * *", importcsv);
