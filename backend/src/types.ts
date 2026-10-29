export type TipoImpianto = "stradale" | "autostradale";
export type Impianto = {
    id: number;
    gestore: string;
    bandiera: string;
    tipoImpianto: TipoImpianto;
    nomeImpianto: string;
    indirizzo: string;
    comune: string;
    provincia: string;
    lat: number;
    lon: number;
};

export type TipoCarburante = "benzina" | "gasolio" | "hvo" | "metano" | "gpl";
export type Prezzo = {
    idImpianto: number;
    descCarburante: string;
    tipoCarburante: TipoCarburante;
    prezzo: number; // millieuro, integer
    selfService: boolean;
    data: number; // unix time in seconds, integer
};

export type PricesQueryArgs = {
    tipoCarburante: TipoCarburante | null;
    tipoImpianto: TipoImpianto | null;
    selfService: 0 | 1 | null;
    lat: number | null;
    lon: number | null;
    raggio: number | null;
    maxAge: number | null;
};

export type PricesResultMetadata = {
    extractionTime: number;
    limit: number;
};

export type PricesResultData = Omit<Prezzo, "idImpianto" | "selfService"> &
    Pick<PricesQueryArgs, "selfService"> &
    Omit<Impianto, "id"> & { distanza: number };

export type PricesResult = {
    metadata: PricesResultMetadata;
    prices: PricesResultData[];
};
