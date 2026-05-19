type TipoImpianto = "stradale" | "autostradale";
type Impianto = {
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

type TipoCarburante = "benzina" | "gasolio" | "hvo" | "metano" | "gpl";
type Prezzo = {
  idImpianto: number;
  descCarburante: string;
  tipoCarburante: TipoCarburante;
  prezzo: number;
  selfService: boolean;
  data: Date;
};

type QueryArgsType = {
  tipoCarburante: TipoCarburante;
  tipoImpianto: TipoImpianto;
  selfService: 0 | 1 | null;
  lat: number;
  lon: number;
  raggio: number;
};

type ResultType = Omit<Prezzo, "data" | "idImpianto"> & { data: string } & {
  distanza: number;
} & Omit<Impianto, "id">;
