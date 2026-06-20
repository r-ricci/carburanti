import { CapacitorHttp, HttpOptions, HttpParams } from "@capacitor/core";
import { ResultType } from "../types/types";

const apiUrl: string = "http://localhost:8080";
//const apiUrl: string = "https://carburanti-production.up.railway.app";

async function getRequest(url: string, params?: HttpParams): Promise<unknown> {
  const reqArgs: HttpOptions = {
    url: url,
  };

  if (params !== undefined) {
    reqArgs.params = params;
  }

  try {
    const resp = await CapacitorHttp.get(reqArgs);

    if (resp.status < 200 || resp.status >= 300) {
      throw new Error(`the server returned status ${resp.status}`);
    }

    return resp.data;
  } catch (err: any) {
    console.error(`failed request to ${url}: ${err.message}`);
    throw err;
  }
}

function validatePricesResult(data: unknown): ResultType {}

export async function pricesEndpoint(params: HttpParams): Promise<ResultType> {
  const data = await getRequest(apiUrl + "/api/v1/prices", params);
  return validatePricesResult(data);
}

export type NominatimResult = { name: string; lat: number; lon: number };

function validateNominatimResult(data: unknown): NominatimResult {
  /*
      name: String(addr.display_name),
      lat: Number(addr.lat),
      lon: Number(addr.lon),
  */
}

// https://nominatim.org/release-docs/develop/api/Search/
export async function addressToCoords(
  q: string,
): Promise<NominatimResult[] | null> {
  const data = await getRequest("https://nominatim.openstreetmap.org/search", {
    q: q,
    format: "jsonv2",
    countrycodes: "it",
    layer: "address",
  });

  const results: NominatimResult[] = [];

  if (Array.isArray(data)) {
    for (const v of data) {
      let res: NominatimResult;
      try {
        res = validateNominatimResult(v);
      } catch (err: any) {
        continue;
      }
      results.push(res);
    }
  }

  if (results.length === 0) {
    console.warn("failed to get coordinates from address");
    return null;
  }

  return results;
}

// https://nominatim.org/release-docs/develop/api/Reverse/
export async function coordsToAddress(
  lat: number,
  lon: number,
): Promise<NominatimResult | null> {
  const data = await getRequest("https://nominatim.openstreetmap.org/reverse", {
    lat: String(lat),
    lon: String(lon),
    format: "jsonv2",
    layer: "address",
  });

  try {
    return validateNominatimResult(data);
  } catch (err: any) {
    console.warn("failed to get address from coordinates");
    return null;
  }
}

export async function railwayWakeUp(): Promise<void> {
  try {
    await getRequest(apiUrl);
  } catch {}
}
