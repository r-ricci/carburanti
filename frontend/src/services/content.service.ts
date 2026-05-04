import { CapacitorHttp, HttpParams, HttpResponse } from "@capacitor/core";

const apiUrl: string = "http://127.0.0.1:8090";

type PbTable = { [key: string]: string }[];

function createEndpoint(path: string): (p?: HttpParams) => Promise<PbTable> {
  return async function (params?: HttpParams): Promise<PbTable> {
    if (!params) {
      params = {};
    }
    params.perPage = "65535";

    const ret: PbTable = [];
    for (let page = 1; ; page++) {
      params.page = page.toString();
      try {
        const response: HttpResponse = await CapacitorHttp.get({
          url: apiUrl + path,
          params: params,
        });
        ret.push(...response.data.items);
        if (response.data.page >= response.data.totalPages) {
          break;
        }
      } catch (error) {
        console.error(`Request failed: ${error}`);
        throw error;
      }
    }

    return ret;
  };
}

const listImpianti = createEndpoint("/api/collections/impianti/records");
const listPrezzi = createEndpoint("/api/collections/prezzi/records");
const listBandiere = createEndpoint("/api/collections/bandiere/records");
const listCarburanti = createEndpoint("/api/collections/carburanti/records");

export type { PbTable };
export { listImpianti, listPrezzi, listBandiere, listCarburanti };
