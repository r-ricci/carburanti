"use strict";
routerAdd("GET", "/api/collections/prezzi/query", (event) => {
    class ErrBadReq extends Error {
    }
    function handleRequest() {
        const params = event.requestInfo().query;
        const args = {
            tipoCarburante: "gasolio",
            tipoImpianto: "stradale",
            selfService: 1,
            lat: Number(params.lat),
            lon: Number(params.lon),
            raggio: Number(params.raggio) * 1000,
        };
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
        $app
            .db()
            .newQuery("SELECT prezzi.*, \
        impianti.*, \
        Distance((SELECT MakePoint({:lat}, {:lon}, 4326)), impianti.spatialite_point) AS distanza \
        FROM prezzi, impianti \
        WHERE prezzi.idImpianto = impianti.id \
        AND PtDistWithin((SELECT MakePoint({:lat}, {:lon}, 4326)), impianti.spatialite_point, {:raggio}, TRUE) \
        AND prezzi.tipoCarburante = {:tipoCarburante} \
        AND selfService = {:selfService} \
        ORDER BY prezzi.prezzo ASC, distanza ASC;")
            .bind(args)
            .all(results);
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
