routerAdd("GET", "/api/collections/prezzi/query", (event) => {
    class ErrBadReq extends Error {
    }
    function validateRequest(params) {
        const args = {
            tipoCarburante: "benzina",
            tipoImpianto: "stradale",
            selfService: 2,
            lat: 42.6,
            lon: 12.7,
            raggio: 30 * 1000,
        };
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
                    if (v === "0" || v === "1" || v === "2") {
                        args[k] = Number(v);
                    }
                    else {
                        throw new ErrBadReq(`selfService non valido: ${v}`);
                    }
                    break;
                case "raggio":
                    args[k] = Number(v) * 1000;
                    if (Number.isNaN(args[k])) {
                        throw new ErrBadReq(`raggio non valido: ${v}`);
                    }
                    break;
                case "lat":
                case "lon":
                    args[k] = Number(v);
                    if (Number.isNaN(args[k])) {
                        throw new ErrBadReq(`${k} non valida: ${v}`);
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
            .andWhere($dbx.exp("impianti.tipoImpianto = {:tipoImpianto}"))
            .andWhere($dbx.exp("prezzi.tipoCarburante = {:tipoCarburante}"));
        if (args.selfService !== 2) {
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
