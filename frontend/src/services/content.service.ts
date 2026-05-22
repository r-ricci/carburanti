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

type NominatimResult = { name: string; lat: number; lon: number };

// https://nominatim.org/release-docs/develop/api/Search/
async function addressToCoords(q: string): Promise<NominatimResult[]> {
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
    const results: NominatimResult[] = [];
    try {
      for (const addr of response.data) {
        results.push({
          name: String(addr.display_name),
          lat: Number(addr.lat),
          lon: Number(addr.lon),
        });
      }
    } catch (err) {}
    return results;
  } catch (error) {
    console.error(`Request failed: ${error}`);
    throw error;
  }
}

// https://nominatim.org/release-docs/develop/api/Reverse/
async function coordsToAddress(
  lat: number,
  lon: number,
): Promise<NominatimResult | null> {
  try {
    const response = await CapacitorHttp.get({
      url: "https://nominatim.openstreetmap.org/reverse",
      params: {
        lat: lat.toString(),
        lon: lon.toString(),
        format: "jsonv2",
        layer: "address",
      },
    });
    try {
      return {
        name: String(response.data.display_name),
        lat: Number(response.data.lat),
        lon: Number(response.data.lon),
      };
    } catch (err) {
      return null;
    }
  } catch (error) {
    console.error(`Request failed: ${error}`);
    throw error;
  }
}

export {
  listImpianti,
  listPrezzi,
  queryPrezzi,
  type NominatimResult,
  addressToCoords,
  coordsToAddress,
};
