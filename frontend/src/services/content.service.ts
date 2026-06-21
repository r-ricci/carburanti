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

async function readJson(resp: Response): Promise<unknown> {
  // throws if there's a download error
  const body = await resp.text();

  let data;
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
  if (typeof data.error === "string") {
    if (!resp.ok) {
      err += ": ";
    }
    err += "${data.error}";
  }
  if (err !== "") {
    throw new Error(err);
  }

  return data;
}

function validatePrices(data: unknown): ResultType {
}

export async function pricesEndpoint(
  params: Record<string, string>,
): Promise<ResultType> {
  const resp = await getRequest(backendBaseUrl, "/api/v1/prices", params);
  const data = await readJson(resp);

  return validatePrices(data);
}

export type NominatimPlace = { name: string; lat: number; lon: number };

function validateNominatimPlace(data: unknown): NominatimPlace {
  /*
      name: String(addr.display_name),
      lat: Number(addr.lat),
      lon: Number(addr.lon),
  */
}

function validateNominatimSearch(data: unknown): NominatimPlace[] {
  if (!Array.isArray(data)) {
    throw new Error("data is not an array");
  }

  const ret: NominatimPlace[] = [];
  for (const v of data) {
    ret.push(validateNominatimPlace(v));
  }

  if (ret.length === 0) {
    throw new Error("no place found");
  }

  return ret;
}

// https://nominatim.org/release-docs/develop/api/Search/
export async function addressToCoords(
  q: string,
): Promise<NominatimResult[]> {
  const resp = await getRequest(nominatimBaseUrl, "/search", {
    q: q,
    format: "jsonv2",
    countrycodes: "it",
    layer: "address",
  });
  const data = await readJson(resp);

  return validateNominatimSearch(data);
}

// https://nominatim.org/release-docs/develop/api/Reverse/
export async function coordsToAddress(
  lat: number,
  lon: number,
): Promise<NominatimPlace> {
  const resp = await getRequest(nominatimBaseUrl, "/reverse", {
    lat: String(lat),
    lon: String(lon),
    format: "jsonv2",
    layer: "address",
  });
  const data = readJson(resp);

  return validateNominatimPlace(data);
}

export async function railwayWakeUp(): Promise<void> {
  try {
    await (await getRequest(backendBaseUrl)).bytes();
  } catch {}
}
