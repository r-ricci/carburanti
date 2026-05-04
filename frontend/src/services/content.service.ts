import { CapacitorHttp, HttpResponse } from "@capacitor/core";

const apiUrl: string = "http://127.0.0.1:8090";

type PbTable = { [key: string]: string }[];

function createEndpoint(path: string): () => Promise<PbTable> {
  return async function (): Promise<PbTable> {
    const ret: PbTable = [];

    for (let page = 1; ; page++) {
      try {
        const response: HttpResponse = await CapacitorHttp.get({
          url: apiUrl + path,
          params: {
            page: page.toString(),
            perPage: "65535",
          },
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

    console.log(ret);
    return ret;
  };
}

const listImpianti = createEndpoint("/api/collections/impianti/records");
const listPrezzi = createEndpoint("/api/collections/prezzi/records");
const listBandiere = createEndpoint("/api/collections/bandiere/records");
const listCarburanti = createEndpoint("/api/collections/carburanti/records");

export type { PbTable };
export { listImpianti, listPrezzi, listBandiere, listCarburanti };
