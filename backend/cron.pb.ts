// TODO: try e.g. import http; or import {http};, from ...

// https://pocketbase.io/jsvm/modules/_app.html
// https://pocketbase.io/jsvm/functions/_app.runInTransaction.html
// https://pocketbase.io/jsvm/functions/_app.db.html
// https://pocketbase.io/jsvm/interfaces/dbx.Builder.html
declare var $app: any;

// https://pocketbase.io/jsvm/functions/_http.send.html
declare var $http: any;

// https://pocketbase.io/jsvm/functions/cronAdd.html
declare function cronAdd(
  id: string,
  cronExpr: string,
  handler: () => void,
): void;

cronAdd("importCsv", "0 9 * * *", () => {
  $app.runInTransaction((txApp: any) => {
    function importCsv(txApp: any): void {
      const resp = $http.send({
        method: "GET",
        url: "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv",
      });

      if (resp.statusCode != 200) {
        throw new Error(`http request failed: ${resp.statusCode}`);
      }

      console.log(resp.raw);
    }

    importCsv(txApp);
  });
});
