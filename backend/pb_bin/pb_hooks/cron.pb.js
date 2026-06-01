cronAdd("importCsv", "0 9 * * *", () => {
    const logger = $app.logger();
    $app.runInTransaction((txApp) => {
        try {
            const txDb = txApp.db();
            logger.info("importCsv() started");
            const startTime = new Date();
            const impiantiUrl = "https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv";
            const prezziUrl = "https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv";
            const rowSeparator = "\n";
            const columnSeparator = "|";
            class CsvNormalizationError extends Error {
            }
            function importFile(data, columnNames, normalize, tableName) {
                const lines = data.split(rowSeparator);
                if (lines.length < 2) {
                    throw new Error("missing header");
                }
                const headerLine = lines[1];
                const header = headerLine.split(columnSeparator);
                for (const f of columnNames) {
                    if (!header.includes(f)) {
                        throw new Error(`missing required field (${f}) from csv header: ${headerLine}`);
                    }
                }
                if (header.length !== columnNames.size) {
                    logger.warn(`importCsv(): header has more fields than expected: ${headerLine}`);
                }
                for (let l of lines.slice(2)) {
                    l = l
                        .replaceAll(" | gestori.prezzibenzina.it", "")
                        .replaceAll(" | BENZINA.IT", "");
                    const fields = l.split(columnSeparator);
                    if (header.length !== fields.length) {
                        logger.warn(`importCsv(): skipping line with incorrect number of fields: ${l}`);
                        continue;
                    }
                    const row = {};
                    for (let i = 0; i < header.length; i++) {
                        row[header[i]] = csvStripQuotes(fields[i]);
                    }
                    try {
                        txDb.insert(tableName, normalize(row));
                    }
                    catch (e) {
                        if (e instanceof CsvNormalizationError) {
                            logger.warn(`importCsv(): ${e.message}; skipping line: ${l}`);
                            continue;
                        }
                        throw e;
                    }
                }
            }
            function csvStripQuotes(s) {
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
            function csvNormIntNotNull(s) {
                const n = Number.parseInt(s);
                if (Number.isNaN(n)) {
                    throw new CsvNormalizationError(`invalid integer: ${s}`);
                }
                return n;
            }
            function csvNormFloat(s) {
                const n = Number.parseFloat(s);
                if (Number.isNaN(n)) {
                    throw new CsvNormalizationError(`invalid float: ${s}`);
                }
                return n;
            }
            function csvNormBool(s) {
                if (s === "0") {
                    return false;
                }
                else if (s === "1") {
                    return true;
                }
                throw new CsvNormalizationError(`invalid boolean: ${s}`);
            }
            function csvParseDate(s) {
                const reg = /^([0-9]{2})\/([0-9]{2})\/([0-9]{4}) ([0-9]{2}):([0-9]{2}):([0-9]{2})$/;
                const d = reg.exec(s);
                if (d === null) {
                    throw new CsvNormalizationError(`invalid date: ${s}`);
                }
                try {
                    return new Date(csvNormIntNotNull(d[3]), csvNormIntNotNull(d[2]) - 1, csvNormIntNotNull(d[1]), csvNormIntNotNull(d[4]) - 1, csvNormIntNotNull(d[5]), csvNormIntNotNull(d[6]));
                }
                catch (e) {
                    throw new CsvNormalizationError(`can't convert string to Date: ${e.message}`);
                }
            }
            function getTipoCarburante(desc) {
                const d = desc.toLowerCase();
                if (/hvo/.exec(d)) {
                    return "hvo";
                }
                else if (/gasolio|diesel/.exec(d)) {
                    return "gasolio";
                }
                else if (/benzina|super|verde|^v-power$|^f-?101$|^hiq perform\+$/.exec(d)) {
                    return "benzina";
                }
                else if (/metano/.exec(d)) {
                    return "metano";
                }
                else if (/gpl|gnl|l-gnc/.exec(d)) {
                    return "gpl";
                }
                throw new CsvNormalizationError(`unknown type of fuel: ${desc}`);
            }
            function normalizeImpianto(row) {
                const tipo = row["Tipo Impianto"].toLowerCase();
                if (tipo !== "stradale" && tipo !== "autostradale") {
                    throw new CsvNormalizationError(`invalid type: ${tipo}`);
                }
                const lat = csvNormFloat(row.Latitudine);
                if (lat < -90 || lat > 90 || !lat) {
                    throw new CsvNormalizationError(`invalid latitude: ${lat}`);
                }
                const lon = csvNormFloat(row.Longitudine);
                if (lon <= -180 || lon > 180 || !lon) {
                    throw new CsvNormalizationError(`invalid longitude: ${lat}`);
                }
                if (!row.Bandiera) {
                    throw new CsvNormalizationError("emtpy flag");
                }
                const ret = {
                    id: csvNormIntNotNull(row.idImpianto),
                    gestore: row.Gestore,
                    bandiera: row.Bandiera,
                    tipoImpianto: tipo,
                    nomeImpianto: row["Nome Impianto"],
                    indirizzo: row.Indirizzo,
                    comune: row.Comune,
                    provincia: row.Provincia,
                    lat: lat,
                    lon: lon,
                };
                return ret;
            }
            function normalizePrezzo(row) {
                const prezzo = csvNormFloat(row.prezzo);
                if (prezzo <= 0) {
                    throw new CsvNormalizationError(`invalid price: ${prezzo}`);
                }
                return {
                    idImpianto: csvNormIntNotNull(row.idImpianto),
                    descCarburante: row.descCarburante,
                    tipoCarburante: getTipoCarburante(row.descCarburante),
                    prezzo: prezzo,
                    selfService: csvNormBool(row.isSelf),
                    data: csvParseDate(row.dtComu),
                };
            }
            function downloadFile(url) {
                const response = $http.send({ method: "GET", url: url });
                if (response.statusCode != 200) {
                    throw new Error(`Response status: ${response.statusCode}`);
                }
                return response.raw;
            }
            txDb.newQuery("DELETE FROM prezzi; DELETE FROM impianti;").execute();
            importFile(downloadFile(impiantiUrl), new Set([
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
            ]), normalizeImpianto, "impianti");
            importFile(downloadFile(prezziUrl), new Set(["idImpianto", "descCarburante", "prezzo", "isSelf", "dtComu"]), normalizePrezzo, "prezzi");
            logger.info("importCsv(): populating spatialite points");
            txDb.newQuery("SELECT InitSpatialMetadata();").execute();
            txDb
                .newQuery("UPDATE impianti SET spatialite_point = MakePoint(lat, lon, 4326);")
                .execute();
            const endTime = new Date();
            logger.info(`importCsv() succeeded in ${(endTime - startTime) / 1000} seconds`);
        }
        catch (e) {
            logger.error(`importCsv() failed: ${e}`);
            throw e;
        }
    });
});
