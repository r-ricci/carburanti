import { ResultType } from "../types/types";

//const backendBaseUrl = "https://carburanti-production.up.railway.app";
const backendBaseUrl = "http://localhost:8080";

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

function validatePricesResult(data: unknown): ResultType {}

function validatePricesError(data: unknown): ?{};

export async function pricesEndpoint(
  params: Record<string, string>,
): Promise<ResultType> {
  const resp = await getRequest(backendBaseUrl, "/api/v1/prices", params);
  return validatePricesResult(resp.body);
}

export type NominatimResult = { name: string; lat: number; lon: number };

function validateNominatimResult(data: unknown): NominatimResult {
  /*
      name: String(addr.display_name),
      lat: Number(addr.lat),
      lon: Number(addr.lon),
  */
}

function validateNominatimError(data: unknown): ?{};

// https://nominatim.org/release-docs/develop/api/Search/
export async function addressToCoords(
  q: string,
): Promise<NominatimResult[] | null> {
  const resp = await getRequest(nominatimBaseUrl, "/search", {
    q: q,
    format: "jsonv2",
    countrycodes: "it",
    layer: "address",
  });

  const results: NominatimResult[] = [];

  if (Array.isArray(resp.body)) {
    for (const v of resp.body) {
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
  const resp = await getRequest(nominatimBaseUrl, "/reverse", {
    lat: String(lat),
    lon: String(lon),
    format: "jsonv2",
    layer: "address",
  });

  try {
    return validateNominatimResult(resp.body);
  } catch (err: any) {
    console.warn("failed to get address from coordinates");
    return null;
  }
}

export async function railwayWakeUp(): Promise<void> {
  try {
    await getRequest(backendBaseUrl);
  } catch {}
}
