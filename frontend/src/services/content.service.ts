import { CapacitorHttp, HttpParams } from "@capacitor/core";

//const apiUrl: string = "http://127.0.0.1:8080";
const apiUrl: string = "https://carburanti-production.up.railway.app";

async function pricesEndpoint(params: HttpParams): Promise<any> {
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

async function railwayWakeUp(): Promise<void> {
  try {
    await CapacitorHttp.get({ url: apiUrl });
  } catch {}
}

export {
  pricesEndpoint,
  type NominatimResult,
  addressToCoords,
  coordsToAddress,
  railwayWakeUp,
};
