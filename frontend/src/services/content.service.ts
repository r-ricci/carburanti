import { CapacitorHttp, HttpResponse } from "@capacitor/core";

const apiUrl: string = "http://127.0.0.1:8090";

function createEndpoint(path: string): () => Promise<any> {
  return async function (): Promise<any> {
    try {
      const response: HttpResponse = await CapacitorHttp.get({
        url: apiUrl + path,
      });
      return response.data;
    } catch (error) {
      console.error(`Errore chiamata http: ${error}`);
      throw error;
    }
  };
}

const listImpianti = createEndpoint("/api/collections/impianti/records");
const listPrezzi = createEndpoint("/api/collections/prezzi/records");
const listBandiere = createEndpoint("/api/collections/bandiere/records");
const listCarburanti = createEndpoint("/api/collections/carburanti/records");

export { listImpianti, listPrezzi, listBandiere, listCarburanti };
