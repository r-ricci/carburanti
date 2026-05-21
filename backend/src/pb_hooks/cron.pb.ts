// https://pocketbase.io/jsvm/
/// <reference path="../../pb_data/types.d.ts" />

/// <reference path="../carburanti.d.ts" />

cronAdd("importCsv", "0 9 * * *", () => {
  const logger = $app.logger();

  $app.runInTransaction((txApp) => {
    try {
      importCsv(txApp);
    } catch (e) {
      logger.error(`importCsv() failed: ${e}`);
      throw e;
    }
  });
});
