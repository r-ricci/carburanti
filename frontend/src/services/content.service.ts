import type {
    PricesQueryArgs,
    PricesResult,
    PricesResultData,
} from "../types/types";

const backendBaseUrl = "https://carburanti.r-ricci.it";
//const backendBaseUrl = "http://localhost:8080";

const nominatimBaseUrl = "https://nominatim.openstreetmap.org";

async function getRequest(
    base: string,
    path?: string,
    params?: Record<string, string>,
): Promise<Response> {
    const url = new URL(base);
    if (path !== undefined) {
        url.pathname = path;
    }
    if (params !== undefined) {
        url.search = new URLSearchParams(params).toString();
    }
    return fetch(url, { method: "GET" });
}

async function readJson(resp: Response): Promise<unknown> {
    // throws if there's a download error
    const body = await resp.text();

    let data: unknown;
    try {
        // only throws on parse errors, not on download errors
        data = JSON.parse(body);
    } catch {
        data = {};
    }

    let err = "";
    if (!resp.ok) {
        err = `${resp.status} ${resp.statusText}`;
    }
    if (
        typeof data === "object" &&
        data !== null &&
        "error" in data &&
        typeof data.error === "string"
    ) {
        if (!resp.ok) {
            err += ": ";
        }
        err += `${data.error}`;
    }
    if (err !== "") {
        throw new Error(err);
    }

    return data;
}

// TODO: maybe use zod or ajv to validate

function validatePrice(data: unknown): PricesResultData {
    if (typeof data !== "object" || data === null) {
        throw new Error("price is not a non-null object");
    }

    if (!("gestore" in data) || typeof data.gestore !== "string") {
        throw new Error("missing or invalid property gestore");
    }
    if (!("bandiera" in data) || typeof data.bandiera !== "string") {
        throw new Error("missing or invalid property bandiera");
    }
    if (
        !("tipoImpianto" in data) ||
        (data.tipoImpianto !== "stradale" &&
            data.tipoImpianto !== "autostradale")
    ) {
        throw new Error("missing or invalid property tipoImpianto");
    }
    if (!("nomeImpianto" in data) || typeof data.nomeImpianto !== "string") {
        throw new Error("missing or invalid property nomeImpianto");
    }
    if (!("indirizzo" in data) || typeof data.indirizzo !== "string") {
        throw new Error("missing or invalid property indirizzo");
    }
    if (!("comune" in data) || typeof data.comune !== "string") {
        throw new Error("missing or invalid property comune");
    }
    if (!("provincia" in data) || typeof data.provincia !== "string") {
        throw new Error("missing or invalid property provincia");
    }
    if (
        !("lat" in data) ||
        typeof data.lat !== "number" ||
        !Number.isFinite(data.lat)
    ) {
        throw new Error("missing or invalid property lat");
    }
    if (
        !("lon" in data) ||
        typeof data.lon !== "number" ||
        !Number.isFinite(data.lon)
    ) {
        throw new Error("missing or invalid property lon");
    }
    if (
        !("descCarburante" in data) ||
        typeof data.descCarburante !== "string"
    ) {
        throw new Error("missing or invalid property descCarburante");
    }
    if (
        !("tipoCarburante" in data) ||
        (data.tipoCarburante !== "benzina" &&
            data.tipoCarburante !== "gasolio" &&
            data.tipoCarburante !== "hvo" &&
            data.tipoCarburante !== "metano" &&
            data.tipoCarburante !== "gpl")
    ) {
        throw new Error("missing or invalid property tipoCarburante");
    }
    if (
        !("prezzo" in data) ||
        typeof data.prezzo !== "number" ||
        (!Number.isInteger(data.prezzo) && data.prezzo < 0)
    ) {
        throw new Error("missing or invalid property prezzo");
    }
    if (
        !("selfService" in data) ||
        (data.selfService !== 0 && data.selfService !== 1)
    ) {
        throw new Error("missing or invalid property selfService");
    }
    const selfService = Boolean(data.selfService);
    if (
        !("data" in data) ||
        typeof data.data !== "number" ||
        !Number.isInteger(data.data)
    ) {
        throw new Error("missing or invalid property data");
    }
    if (
        !("distanza" in data) ||
        typeof data.distanza !== "number" ||
        !Number.isFinite(data.distanza) ||
        data.distanza < 0
    ) {
        throw new Error("missing or invalid property distanza");
    }

    return {
        bandiera: data.bandiera,
        comune: data.comune,
        data: data.data,
        descCarburante: data.descCarburante,
        distanza: data.distanza,
        gestore: data.gestore,
        indirizzo: data.indirizzo,
        lat: data.lat,
        lon: data.lon,
        nomeImpianto: data.nomeImpianto,
        prezzo: data.prezzo,
        provincia: data.provincia,
        selfService: selfService,
        tipoCarburante: data.tipoCarburante,
        tipoImpianto: data.tipoImpianto,
    };
}

function validatePricesResult(data: unknown): PricesResult {
    if (typeof data !== "object" || data === null) {
        throw new Error("data is not a non-null object");
    }

    if (
        !("metadata" in data) ||
        typeof data.metadata !== "object" ||
        data.metadata === null
    ) {
        throw new Error("missing or invalid property metadata");
    }
    const meta = data.metadata;
    if (
        !("extractionTime" in meta) ||
        typeof meta.extractionTime !== "number" ||
        !Number.isInteger(meta.extractionTime)
    ) {
        throw new Error("missing or invalid property extractionTime");
    }
    if (
        !("limit" in meta) ||
        typeof meta.limit !== "number" ||
        !Number.isInteger(meta.limit)
    ) {
        throw new Error("missing or invalid property limit");
    }

    if (!("prices" in data) || !Array.isArray(data.prices)) {
        throw new Error("property prices is missing or is not an array");
    }
    const prices: PricesResultData[] = [];
    for (const v of data.prices) {
        prices.push(validatePrice(v));
    }

    return {
        metadata: {
            extractionTime: meta.extractionTime,
            limit: meta.limit,
        },
        prices: prices,
    };
}

export async function pricesEndpoint(
    args: PricesQueryArgs,
): Promise<PricesResult> {
    if (args.lat !== null && args.lon !== null) {
        // round coordinates to preserve user's privacy
        // https://xkcd.com/2170/
        // https://wiki.openstreetmap.org/wiki/Precision_of_coordinates
        args.lat = Math.round(args.lat * 100) / 100;
        args.lon = Math.round(args.lon * 100) / 100;
    }

    const stringArgs: { [key: string]: string } = {};
    for (const [k, v] of Object.entries(args)) {
        stringArgs[k] = v === null ? "" : String(v);
    }
    if (args.selfService === 0) {
        stringArgs.selfService = "false";
    } else if (args.selfService === 1) {
        stringArgs.selfService = "true";
    }

    const resp = await getRequest(backendBaseUrl, "/api/v1/prices", stringArgs);
    const data = await readJson(resp);

    return validatePricesResult(data);
}

export type NominatimPlace = {
    display_name: string;
    lat: number;
    lon: number;
    type?: string;
    category?: string;
    addresstype?: string;
};

function validateNominatimPlace(data: unknown): NominatimPlace {
    if (typeof data !== "object" || data === null) {
        throw new Error("data is not a non-null object");
    }

    if (!("display_name" in data) || typeof data.display_name !== "string") {
        throw new Error("missing or invalid property display_name");
    }

    if (!("lat" in data) || typeof data.lat !== "string") {
        throw new Error("missing or invalid property lat");
    }
    const lat = Number(data.lat);
    if (!Number.isFinite(lat)) {
        throw new Error("invalid property lat");
    }

    if (!("lon" in data) || typeof data.lon !== "string") {
        throw new Error("missing or invalid property lon");
    }
    const lon = Number(data.lon);
    if (!Number.isFinite(lon)) {
        throw new Error("invalid property lon");
    }

    const ret: NominatimPlace = {
        display_name: data.display_name,
        lat: lat,
        lon: lon,
    };

    if ("type" in data && typeof data.type === "string") {
        ret.type = data.type;
    }
    if ("category" in data && typeof data.category === "string") {
        ret.category = data.category;
    }
    if ("addresstype" in data && typeof data.addresstype === "string") {
        ret.addresstype = data.addresstype;
    }

    return ret;
}

function validateNominatimSearch(data: unknown): NominatimPlace[] {
    if (!Array.isArray(data)) {
        throw new Error("data is not an array");
    }

    const ret: NominatimPlace[] = [];
    for (const v of data) {
        ret.push(validateNominatimPlace(v));
    }

    return ret;
}

// https://nominatim.org/release-docs/develop/api/Search/
export async function addressToCoords(q: string): Promise<NominatimPlace[]> {
    const resp = await getRequest(nominatimBaseUrl, "/search", {
        q: q,
        format: "jsonv2",
        countrycodes: "it",
        "accept-language": "it",
    });
    const data = await readJson(resp);

    let ret = validateNominatimSearch(data);

    ret = ret.filter((v) => {
        if (v.type === "bus_stop") {
            return false;
        }
        return true;
    });

    // problem: the first result for "fermo" or "ascoli piceno" is the province, not the town
    // solution: move elements with addresstype === "county" at bottom
    // keep current order for other elements
    // .sort() is stable https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort#sort_stability
    ret.sort((a, b) => {
        if (a.addresstype && b.addresstype) {
            if (a.addresstype !== "county" && b.addresstype === "county") {
                return -1;
            }
            if (b.addresstype !== "county" && a.addresstype === "county") {
                return 1;
            }
        }

        return 0;
    });

    return ret;
}
