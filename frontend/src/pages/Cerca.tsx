import { useEffect, useState } from "react";
import {
  IonButton,
  IonContent,
  IonPage,
  IonSearchbar,
  IonIcon,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonItem,
  IonList,
  IonRadio,
  IonRadioGroup,
  IonRange,
  IonText,
  IonGrid,
} from "@ionic/react";
import { locationOutline, searchOutline } from "ionicons/icons";
import { Geolocation } from "@capacitor/geolocation";

import {
  pricesEndpoint,
  type NominatimPlace,
  addressToCoords,
  railwayWakeUp,
} from "../services/content.service";

import { PricesQueryArgs, PricesResult } from "../types/types";

import DisplayPrezzi from "../components/DisplayPrezzi";

const env = import.meta.env;

if (env.PROD) {
  console.log = () => {};
}

const Cerca: React.FC = () => {
  const [apiArgs, setApiArgs] = useState<PricesQueryArgs>({
    tipoImpianto: "stradale",
    tipoCarburante: "benzina",
    raggio: 10000,
    selfService: null,
    lat: null,
    lon: null,
    maxAge: 7 * 24 * 3600,
  });

  const [results, setResults] = useState<PricesResult | null>(null);

  const [currentLocation, setCurrentLocation] = useState<
    NominatimPlace | undefined
  >(undefined);

  const [placeQuery, setPlaceQuery] = useState<string | null>(null);

  async function resolveAddress(s: string) {
    if (!s) {
      return;
    }
    console.log("resolving address");
    const addresses = await addressToCoords(s);
    console.log("resolved address");
    if (addresses.length > 0) {
      const addr = addresses[0]!;
      setApiArgs({
        ...apiArgs,
        lat: addr.lat,
        lon: addr.lon,
      });
      setCurrentLocation(addr);
      setPlaceQuery(s);
    }
  }

  async function searchPrices() {
    if (!apiArgs.lat && !apiArgs.lon) {
      return;
    }
    const stringArgs: { [key: string]: string } = {};
    for (const [k, v] of Object.entries(apiArgs)) {
      stringArgs[k] = String(v);
    }
    if (apiArgs.selfService === null) {
      stringArgs.selfService = "";
    }
    console.log("querying prices");
    setResults(await pricesEndpoint(stringArgs));
    console.log("queried prices");
  }

  async function getPosition() {
    let coords: { lat: number; lon: number };

    try {
      console.log("getting position");
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        enableLocationFallback: true,
        maximumAge: 60000,
      });
      console.log("got position");

      coords = {
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
      };

      setApiArgs({
        ...apiArgs,
        lat: coords.lat,
        lon: coords.lon,
      });
      setCurrentLocation({
        display_name: `${coords.lat.toFixed(2)}, ${coords.lon.toFixed(2)}`,
        lat: coords.lat,
        lon: coords.lon,
      });
    } catch (err: any) {
      console.error(err.toString());
      return;
    }
  }

  useEffect(() => {
    getPosition();
    railwayWakeUp();
  }, []);

  function Filtri() {
    const [tmpRaggio, setTmpRaggio] = useState(
      Math.round(apiArgs.raggio! / 1000),
    );

    return (
      <>
        <IonList className="ion-padding">
          <IonItem>
            <IonGrid>
              <IonSearchbar
                enterKeyHint="search"
                inputMode="search"
                placeholder="Luogo (città, indirizzo, ...)"
                searchIcon={locationOutline}
                onIonChange={async (e) => {
                  if (e.detail.value) {
                    await resolveAddress(e.detail.value);
                  }
                }}
              />
              <IonText>
                Luogo corrente:{" "}
                {currentLocation
                  ? currentLocation.display_name
                  : "non impostato"}
              </IonText>
            </IonGrid>
          </IonItem>

          <IonItem>
            <IonGrid>
              <IonRadioGroup
                value={apiArgs.tipoCarburante}
                onIonChange={(e) => {
                  setApiArgs({ ...apiArgs, tipoCarburante: e.detail.value });
                }}
              >
                <IonRadio value="benzina">Benzina</IonRadio>
                <IonRadio value="gasolio">Gasolio</IonRadio>
                <IonRadio value="metano">Metano</IonRadio>
                <IonRadio value="gpl">GPL</IonRadio>
                <IonRadio value="hvo">HVO</IonRadio>
              </IonRadioGroup>
            </IonGrid>
          </IonItem>

          <IonItem>
            <IonGrid>
              <IonRadioGroup
                value={String(apiArgs.selfService ?? "")}
                onIonChange={(e) => {
                  setApiArgs({
                    ...apiArgs,
                    selfService: e.detail.value === "" ? null : e.detail.value,
                  });
                }}
              >
                <IonRadio value="false">Solo servito</IonRadio>
                <IonRadio value="true">Solo self</IonRadio>
                <IonRadio value="">Self e servito</IonRadio>
              </IonRadioGroup>
            </IonGrid>
          </IonItem>

          <IonItem>
            <IonGrid>
              <IonRadioGroup
                value={apiArgs.tipoImpianto}
                onIonChange={(e) => {
                  setApiArgs({ ...apiArgs, tipoImpianto: e.detail.value });
                }}
              >
                <IonRadio value="stradale">Stradale</IonRadio>
                <IonRadio value="autostradale">Autostradale</IonRadio>
              </IonRadioGroup>
            </IonGrid>
          </IonItem>

          <IonItem>
            <IonGrid>
              <IonText>Distanza massima: {tmpRaggio} km</IonText>
              <IonRange
                min={0}
                max={50}
                value={tmpRaggio}
                onIonInput={(e) => {
                  setTmpRaggio(Number(e.detail.value));
                }}
                onIonChange={(e) => {
                  setApiArgs({
                    ...apiArgs,
                    raggio: Number(e.detail.value) * 1000,
                  });
                }}
              ></IonRange>
            </IonGrid>
          </IonItem>
        </IonList>

        <IonButton
          expand="block"
          className="ion-margin"
          onClick={async () => {
            if (currentLocation) {
              await searchPrices();
            }
          }}
        >
          <IonIcon icon={searchOutline} /> Cerca distributori
        </IonButton>
      </>
    );
  }

  function Risultati() {
    return (
      <>
        <IonButton
          fill="outline"
          expand="block"
          className="ion-margin"
          size="small"
          onClick={() => {
            setResults(null);
          }}
        >
          <IonIcon icon={searchOutline} />
          Nuova ricerca
        </IonButton>

        <DisplayPrezzi
          results={results}
          query={apiArgs}
          placeQuery={placeQuery}
        />
      </>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Ricerca prezzi carburanti</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        {results === null ? <Filtri /> : <Risultati />}

        <hr />
        <div
          className="ion-text-center ion-margin"
          style={{ "font-size": "smaller" } as React.CSSProperties}
        >
          <IonText>
            <p>
              Dati sui carburanti forniti dal{" "}
              <a
                rel="noreferrer"
                href="https://www.mimit.gov.it/it/open-data/elenco-dataset/carburanti-prezzi-praticati-e-anagrafica-degli-impianti"
              >
                Ministero delle Imprese e del Made in Italy
              </a>{" "}
              con licenza{" "}
              <a
                rel="noreferrer"
                href="https://www.dati.gov.it/content/italian-open-data-license-v20"
                className="ion-text-nowrap"
              >
                IODL 2.0
              </a>
              .
            </p>
            <p>
              La funzionalità di georeferenziazione della barra di ricerca
              utilizza un servizio fornito da{" "}
              <a
                rel="noreferrer"
                href="https://www.openstreetmap.org/copyright"
              >
                OpenStreetMap
              </a>{" "}
              (
              <a
                rel="noreferrer"
                href="https://osmfoundation.org/wiki/Privacy_Policy"
              >
                Privacy Policy
              </a>
              ) .
            </p>
            <p>
              Privacy Policy di questo servizio:{" "}
              <a rel="noreferrer" href="/privacy.html">
                qui
              </a>
              .
            </p>
          </IonText>
        </div>
        {/* on recent android versions, if the navigation buttons are used,
          the button bar is semi-transparent and is displayed over the content, covering it.
          using a footer toolbar solves this, but i don't want to reduce the actual content size.
          i wasn't able to find a way to solve this, so i manually set a large bottom margin.
          this way the navigation bar only covers empty space.*/}
        <div style={{ "margin-bottom": "20%" } as React.CSSProperties} />
      </IonContent>
    </IonPage>
  );
};

export default Cerca;
