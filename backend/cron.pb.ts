/// <reference path="./pb_data/types.d.ts"/>
// https://pocketbase.io/jsvm/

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
