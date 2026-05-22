onBootstrap((e) => {
    e.next();
    const collections = [
        {
            id: "pbc_558307962",
            listRule: "",
            viewRule: "",
            createRule: null,
            updateRule: null,
            deleteRule: null,
            name: "impianti",
            type: "base",
            fields: [
                {
                    autogeneratePattern: "",
                    help: "",
                    hidden: false,
                    id: "text3208210256",
                    max: 0,
                    min: 1,
                    name: "id",
                    pattern: "^[0-9]+$",
                    presentable: false,
                    primaryKey: true,
                    required: true,
                    system: true,
                    type: "text",
                },
                {
                    autogeneratePattern: "",
                    help: "",
                    hidden: false,
                    id: "text2989595798",
                    max: 0,
                    min: 0,
                    name: "gestore",
                    pattern: "",
                    presentable: false,
                    primaryKey: false,
                    required: false,
                    system: false,
                    type: "text",
                },
                {
                    autogeneratePattern: "",
                    help: "",
                    hidden: false,
                    id: "text2884598689",
                    max: 0,
                    min: 0,
                    name: "bandiera",
                    pattern: "",
                    presentable: false,
                    primaryKey: false,
                    required: true,
                    system: false,
                    type: "text",
                },
                {
                    help: "",
                    hidden: false,
                    id: "select1882004807",
                    maxSelect: 1,
                    name: "tipoImpianto",
                    presentable: false,
                    required: true,
                    system: false,
                    type: "select",
                    values: ["stradale", "autostradale"],
                },
                {
                    autogeneratePattern: "",
                    help: "",
                    hidden: false,
                    id: "text1421693708",
                    max: 0,
                    min: 0,
                    name: "nomeImpianto",
                    pattern: "",
                    presentable: false,
                    primaryKey: false,
                    required: false,
                    system: false,
                    type: "text",
                },
                {
                    autogeneratePattern: "",
                    help: "",
                    hidden: false,
                    id: "text388869289",
                    max: 0,
                    min: 0,
                    name: "indirizzo",
                    pattern: "",
                    presentable: false,
                    primaryKey: false,
                    required: false,
                    system: false,
                    type: "text",
                },
                {
                    autogeneratePattern: "",
                    help: "",
                    hidden: false,
                    id: "text2031118928",
                    max: 0,
                    min: 0,
                    name: "comune",
                    pattern: "",
                    presentable: false,
                    primaryKey: false,
                    required: false,
                    system: false,
                    type: "text",
                },
                {
                    autogeneratePattern: "",
                    help: "",
                    hidden: false,
                    id: "text3550147091",
                    max: 0,
                    min: 0,
                    name: "provincia",
                    pattern: "",
                    presentable: false,
                    primaryKey: false,
                    required: false,
                    system: false,
                    type: "text",
                },
                {
                    help: "",
                    hidden: false,
                    id: "number2499937429",
                    max: 90,
                    min: -90,
                    name: "lat",
                    onlyInt: false,
                    presentable: false,
                    required: true,
                    system: false,
                    type: "number",
                },
                {
                    help: "",
                    hidden: false,
                    id: "number4142125153",
                    max: 180,
                    min: -180,
                    name: "lon",
                    onlyInt: false,
                    presentable: false,
                    required: true,
                    system: false,
                    type: "number",
                },
                {
                    autogeneratePattern: "",
                    help: "",
                    hidden: false,
                    id: "text363290636",
                    max: 0,
                    min: 0,
                    name: "spatialite_point",
                    pattern: "",
                    presentable: false,
                    primaryKey: false,
                    required: false,
                    system: false,
                    type: "text",
                },
            ],
            indexes: [],
            system: false,
        },
        {
            id: "pbc_3133259956",
            listRule: "",
            viewRule: "",
            createRule: null,
            updateRule: null,
            deleteRule: null,
            name: "prezzi",
            type: "base",
            fields: [
                {
                    autogeneratePattern: "[a-z0-9]{15}",
                    help: "",
                    hidden: false,
                    id: "text3208210256",
                    max: 15,
                    min: 15,
                    name: "id",
                    pattern: "^[a-z0-9]{15}$",
                    presentable: false,
                    primaryKey: true,
                    required: true,
                    system: true,
                    type: "text",
                },
                {
                    cascadeDelete: false,
                    collectionId: "pbc_558307962",
                    help: "",
                    hidden: false,
                    id: "relation2288707414",
                    maxSelect: 1,
                    minSelect: 0,
                    name: "idImpianto",
                    presentable: false,
                    required: true,
                    system: false,
                    type: "relation",
                },
                {
                    autogeneratePattern: "",
                    help: "",
                    hidden: false,
                    id: "text1214960754",
                    max: 0,
                    min: 0,
                    name: "descCarburante",
                    pattern: "",
                    presentable: false,
                    primaryKey: false,
                    required: false,
                    system: false,
                    type: "text",
                },
                {
                    help: "",
                    hidden: false,
                    id: "select2654862175",
                    maxSelect: 1,
                    name: "tipoCarburante",
                    presentable: false,
                    required: true,
                    system: false,
                    type: "select",
                    values: ["benzina", "gasolio", "hvo", "metano", "gpl"],
                },
                {
                    help: "",
                    hidden: false,
                    id: "number1689327823",
                    max: null,
                    min: null,
                    name: "prezzo",
                    onlyInt: false,
                    presentable: false,
                    required: true,
                    system: false,
                    type: "number",
                },
                {
                    help: "",
                    hidden: false,
                    id: "bool2068527459",
                    name: "selfService",
                    presentable: false,
                    required: false,
                    system: false,
                    type: "bool",
                },
                {
                    help: "",
                    hidden: false,
                    id: "date2918445923",
                    max: "",
                    min: "",
                    name: "data",
                    presentable: false,
                    required: true,
                    system: false,
                    type: "date",
                },
            ],
            indexes: [],
            system: false,
        },
    ];
    const appLogger = e.app.logger();
    const logger = {
        info: (s) => {
            appLogger.info(s);
            console.info(s);
        },
        error: (s) => {
            appLogger.error(s);
            console.error(s);
        },
    };
    logger.info("bootstrapping...");
    try {
        logger.info("importing settings...");
        let settings = e.app.settings();
        settings.meta.appName = "carburanti";
        settings.meta.appURL = "https://carburanti-production.up.railway.app";
        settings.trustedProxy.headers = ["X-Forwarded-For"];
        e.app.save(settings);
        const foundColls = new Set();
        for (const c of e.app.findAllCollections("base")) {
            c !== undefined && foundColls.add(c.tableName());
        }
        if (foundColls.has("impianti") && foundColls.has("prezzi")) {
            logger.info("collections already exist");
        }
        else {
            logger.info("creating collections...");
            e.app.importCollections(collections, true);
            logger.info("importing data...");
            let jobFound = false;
            for (const job of e.app.cron().jobs()) {
                if (job !== undefined && job.id() === "importCsv") {
                    job.run();
                    jobFound = true;
                }
            }
            if (!jobFound) {
                throw new Error('job named "importCsv" not found');
            }
        }
        logger.info("bootstrapped successfully");
    }
    catch (err) {
        logger.error(`bootstrap failed: ${err.toString()}`);
        throw err;
    }
});
