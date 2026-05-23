import { useEffect, useRef, useState } from "react";
import {
  IonButton,
  IonContent,
  IonPage,
  IonSearchbar,
  IonIcon,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonModal,
  IonButtons,
} from "@ionic/react";
import { filterOutline, locationOutline, searchOutline } from "ionicons/icons";
import { Geolocation } from "@capacitor/geolocation";

import {
  queryPrezzi,
  type NominatimResult,
  addressToCoords,
  coordsToAddress,
} from "../services/content.service";

/// <reference path="../types/types.d.ts" />

import "./Cerca.css";
import DisplayPrezzi from "../components/DisplayPrezzi";
import Filtri from "../components/Filtri";

const env = import.meta.env;

if (env.PROD) {
  console.log = () => {};
}

const Cerca: React.FC = () => {
  const [apiArgs, setApiArgs] = useState<QueryArgsType>({
    tipoImpianto: "stradale",
    tipoCarburante: "benzina",
    raggio: 20,
    selfService: 2,
    lat: 0,
    lon: 0,
  });

  const [results, setResults] = useState<ResultType[] | undefined>(undefined);

  const [currentLocation, setCurrentLocation] = useState<
    NominatimResult | undefined
  >(undefined);

  const [searchTrigger, setSearchTrigger] = useState<boolean | undefined>(
    undefined,
  );

  const [tmpSearchString, setTmpSearchString] = useState("");

  async function doSearch(s: string) {
    if (!s) {
      return;
    }
    console.log("resolving address");
    const addresses = await addressToCoords(s);
    console.log("resolved address");
    if (addresses.length > 0) {
      const addr = addresses[0] as NominatimResult;
      setApiArgs({
        ...apiArgs,
        lat: addr.lat,
        lon: addr.lon,
      });
      console.log(apiArgs);
      setCurrentLocation(addr);
      setSearchTrigger(!searchTrigger);
    }
  }

  useEffect(() => {
    async function getResults() {
      if (searchTrigger === undefined || (!apiArgs.lat && !apiArgs.lon)) {
        return;
      }
      const stringArgs: { [key: string]: string } = {};
      for (const [k, v] of Object.entries(apiArgs)) {
        stringArgs[k] = String(v);
      }
      console.log("querying prices");
      const p: ResultType[] = (await queryPrezzi(stringArgs)).prezzi;
      console.log("queried prices");
      p.sort((a, b) => a.prezzo - b.prezzo);
      if (p) {
        setResults(p);
      }
    }
    getResults();
  }, [searchTrigger]);

  async function getPosition() {
    try {
      console.log("getting position");
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        enableLocationFallback: true,
        maximumAge: 60000,
      });
      console.log("got position");

      setApiArgs({
        ...apiArgs,
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
      });
    } catch (err: any) {
      console.error(err.toString());
      return;
    }

    try {
      console.log("getting name of place");
      const address = await coordsToAddress(apiArgs.lat, apiArgs.lon);
      console.log("got name of place");
      if (address !== null) {
        setCurrentLocation(address);
      }
    } catch (err: any) {
      console.error(err.toString());
      setCurrentLocation({
        name: `${apiArgs.lat}, ${apiArgs.lon}`,
        lat: apiArgs.lat,
        lon: apiArgs.lon,
      });
    }
  }

  useEffect(() => {
    getPosition();
  }, []);

  const modalFiltri = useRef<HTMLIonModalElement>(null);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Ricerca prezzi</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <div className="controls">
          <div className="search-bar">
            <IonSearchbar
              enterKeyHint="search"
              inputMode="search"
              placeholder={
                currentLocation ? currentLocation.name : "Cerca luogo"
              }
              searchIcon={locationOutline}
              onIonInput={(e) => {
                setTmpSearchString(e.detail.value ?? "");
              }}
              onIonChange={(e) => {
                doSearch(e.detail.value ?? "");
              }}
            />
            <IonButton
              fill="solid"
              onClick={() => {
                doSearch(tmpSearchString);
              }}
            >
              <IonIcon icon={searchOutline} />
            </IonButton>
          </div>
          <IonButton fill="outline" size="small" id="open-modal-filtri">
            <IonIcon icon={filterOutline} />
            Filtri
          </IonButton>
        </div>

        <IonModal ref={modalFiltri} trigger="open-modal-filtri">
          <IonHeader>
            <IonToolbar>
              <IonTitle>Filtri</IonTitle>
              <IonButtons slot="end">
                <IonButton
                  strong={true}
                  onClick={() => {
                    modalFiltri.current?.dismiss();
                  }}
                >
                  Chiudi
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>

          <IonContent>
            <Filtri {apiArgs: apiArgs, setApiArgs: setApiArgs} />
          </IonContent>
        </IonModal>

        <DisplayPrezzi prezzi={results} />
      </IonContent>
    </IonPage>
  );
};

export default Cerca;
