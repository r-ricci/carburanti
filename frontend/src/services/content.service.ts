import { CapacitorHttp, HttpResponse } from "@capacitor/core";

const apiUrl = "http://127.0.0.1:8090";

const listEndpointImpianti = "/api/collections/impianti/records";
const listEndpointPrezzi = "/api/collections/prezzi/records";
const listEndpointBandiere = "/api/collections/bandiere/records";

const listImpianti = async (): Promise<any> => {
  try {
    const response: HttpResponse = await CapacitorHttp.get({
      url: apiUrl + listEndpointImpianti,
    });
    console.log(response);
    return response.data;
  } catch (error) {
    console.error("Errore chiamata http: ", error);
    throw error;
  }
};

const listPrezzi = async (): Promise<any> => {
  try {
    const response: HttpResponse = await CapacitorHttp.get({
      url: apiUrl + listEndpointPrezzi,
    });
    console.log(response);
    return response.data;
  } catch (error) {
    console.error("Errore chiamata http: ", error);
    throw error;
  }
};

const listBandiere = async (): Promise<any> => {
  try {
    const response: HttpResponse = await CapacitorHttp.get({
      url: apiUrl + listEndpointBandiere,
    });
    console.log(response);
    return response.data;
  } catch (error) {
    console.error("Errore chiamata http: ", error);
    throw error;
  }
};

export { listImpianti, listPrezzi, listBandiere };
