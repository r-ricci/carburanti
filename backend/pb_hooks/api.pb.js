"use strict";
routerAdd("GET", "/api/collections/prezzi/query", (event) => {
    class ErrBadReq extends Error {
    }
    function validateRequest(params) {
        const args = {
            tipoCarburante: "benzina",
            tipoImpianto: "stradale",
            selfService: null,
            lat: 42.6,
            lon: 12.7,
            raggio: 30 * 1000,
        };
        let kRaggio = false;
        for (const [k, v] of Object.entries(params ?? {})) {
            switch (k) {
                case "tipoCarburante":
                    if (v !== "benzina" &&
                        v !== "gasolio" &&
                        v !== "hvo" &&
                        v !== "metano" &&
                        v !== "gpl") {
                        throw new ErrBadReq(`tipoCarburante non valido: ${v}`);
                    }
                    args[k] = v;
                    break;
                case "tipoImpianto":
                    if (v !== "stradale" && v !== "autostradale") {
                        throw new ErrBadReq(`tipoImpianto non valido: ${v}`);
                    }
                    args[k] = v;
                    break;
                case "selfService":
                    if (v === "0") {
                        args[k] = 0;
                    }
                    else if (v === "1") {
                        args[k] = 1;
                    }
                    else {
                        throw new ErrBadReq(`selfService non valido: ${v}`);
                    }
                    break;
                case "raggio":
                    kRaggio = true;
                case "lat":
                case "lon":
                    if (v === "") {
                        throw new ErrBadReq(`parametro ${k} vuoto`);
                    }
                    args[k] = Number(v);
                    if (Number.isNaN(args[k])) {
                        throw new ErrBadReq(`${k} non valido: ${v}`);
                    }
                    if (kRaggio) {
                        args[k] *= 1000;
                    }
                    break;
                default:
                    throw new ErrBadReq(`parametro sconosciuto: ${k}`);
            }
        }
        return args;
    }
    function handleRequest() {
        const args = validateRequest(event.requestInfo().query);
        const resultModel = {
            descCarburante: "",
            tipoCarburante: "benzina",
            prezzo: -0,
            selfService: false,
            data: "",
            bandiera: "",
            tipoImpianto: "stradale",
            gestore: "",
            nomeImpianto: "",
            comune: "",
            indirizzo: "",
            provincia: "",
            lat: -0,
            lon: -0,
            distanza: -0,
        };
        const results = arrayOf(new DynamicModel(resultModel));
        let query = $app
            .db()
            .select("prezzi.*", "impianti.*", "Distance((SELECT MakePoint({:lat}, {:lon}, 4326)),\
               impianti.spatialite_point) AS distanza")
            .from("prezzi", "impianti")
            .where($dbx.exp("prezzi.idImpianto = impianti.id"))
            .andWhere($dbx.exp("PtDistWithin((SELECT MakePoint({:lat}, {:lon}, 4326)),\
                          impianti.spatialite_point, {:raggio}, TRUE)"))
            .andWhere($dbx.exp("prezzi.tipoCarburante = {:tipoCarburante}"));
        if (args.selfService !== null) {
            query = query.andWhere($dbx.exp("selfService = {:selfService}"));
        }
        query = query.orderBy("prezzi.prezzo ASC", "distanza ASC");
        query.bind(args).all(results);
        return { prezzi: results };
    }
    try {
        event.json(200, handleRequest());
    }
    catch (err) {
        let status = 500;
        if (err instanceof ErrBadReq) {
            status = 400;
        }
        event.json(status, { error: err.toString() });
    }
});
