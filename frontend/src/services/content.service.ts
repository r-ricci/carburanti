import { CapacitorHttp, HttpParams } from "@capacitor/core";

//const apiUrl: string = "http://127.0.0.1:8080";
const apiUrl: string = "https://carburanti-production.up.railway.app";

type PbTable = { [key: string]: any }[];

function createEndpoint(path: string): (p?: HttpParams) => Promise<PbTable> {
  return async function (params?: HttpParams): Promise<PbTable> {
    params = params ?? {};
    params.perPage = "65535";

    const ret: PbTable = [];
    for (let page = 1; ; page++) {
      params.page = page.toString();
      try {
        const response = await CapacitorHttp.get({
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

async function queryPrezzi(params: HttpParams): Promise<any> {
  params = params ?? {};

  try {
    const response = await CapacitorHttp.get({
      url: apiUrl + "/api/collections/prezzi/query",
      params: params,
    });
    return response.data;
  } catch (error) {
    console.error(`Request failed: ${error}`);
    throw error;
  }
}

// https://nominatim.org/release-docs/develop/api/Search/
async function searchAddress(
  q: string,
): Promise<{ name: string; lat: number; lon: number }[]> {
  try {
    const response = await CapacitorHttp.get({
      url: "https://nominatim.openstreetmap.org/search",
      params: {
        q: q,
        format: "jsonv2",
        countrycodes: "it",
        layer: "address",
      },
    });
    const results: { name: string; lat: number; lon: number }[] = [];
    for (const addr of response.data) {
      results.push({
        name: addr.display_name,
        lat: addr.lat,
        lon: addr.lon,
      });
    }
    return results;
  } catch (error) {
    console.error(`Request failed: ${error}`);
    throw error;
  }
}

export { listImpianti, listPrezzi, queryPrezzi, searchAddress };
