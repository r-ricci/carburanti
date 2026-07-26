import { JSX, useEffect, useState } from "react";
import {
  IonButton,
  IonSearchbar,
  IonIcon,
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

import { PricesQueryArgs, PricesResult } from "../types/types";
import {
  addressToCoords,
  NominatimPlace,
  pricesEndpoint,
} from "../services/content.service";
import Risultati from "./Risultati";

// TODO: maybe use redux ?

export default function Cerca(): JSX.Element {
  const [apiArgs, setApiArgs] = useState<PricesQueryArgs>({
    tipoImpianto: "stradale",
    tipoCarburante: "benzina",
    raggio: 10000,
    selfService: null,
    lat: null,
    lon: null,
    maxAge: 7 * 24 * 3600,
  });

  const [currentLocation, setCurrentLocation] = useState<NominatimPlace | null>(
    null,
  );

  let tmpLocString = "";

  const [results, setResults] = useState<PricesResult | null>(null);

  async function getPosition() {
    try {
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        enableLocationFallback: true,
        maximumAge: 60000,
      });

      setCurrentLocation({
        display_name: `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`,
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
      });
    } catch (err: any) {
      console.error(err.toString());
    }
  }

  async function resolveAddress(): Promise<void> {
    if (!tmpLocString) {
      return;
    }
    const addresses = await addressToCoords(tmpLocString);
    if (addresses.length === 0) {
      throw new Error("cannot geocode");
    }
    setCurrentLocation(addresses[0]!);
    tmpLocString = "";
  }

  async function getResults(): Promise<void> {
    if (currentLocation === null) {
      return;
    }
    const stringArgs: { [key: string]: string } = {};
    for (const [k, v] of Object.entries(apiArgs)) {
      stringArgs[k] = String(v);
    }
    if (apiArgs.selfService === null) {
      stringArgs.selfService = "";
    }
    stringArgs.lat = String(currentLocation.lat);
    stringArgs.lon = String(currentLocation.lon);
    setResults(await pricesEndpoint(stringArgs));
  }

  useEffect(() => {
    getPosition();
  }, []);

  const [tmpRaggio, setTmpRaggio] = useState(
    Math.round(apiArgs.raggio! / 1000),
  );

  function Filtri(): JSX.Element {
    return (
      <>
        <IonList className="ion-padding">
          <IonItem>
            <IonGrid>
              <IonSearchbar
                enterKeyHint="search"
                inputMode="search"
                placeholder="Area di ricerca (città, indirizzo, ...)"
                searchIcon={locationOutline}
                onIonInput={(e) => {
                  if (e.detail.value) {
                    tmpLocString = e.detail.value;
                  } else {
                    tmpLocString = "";
                  }
                }}
                onIonChange={async (e) => {
                  if (e.detail.value) {
                    tmpLocString = e.detail.value;
                    await resolveAddress();
                  }
                }}
              />
              <IonText>
                Area corrente:{" "}
                {currentLocation
                  ? currentLocation.display_name
                  : "non impostata"}
              </IonText>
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
        </IonList>

        <IonButton
          expand="block"
          className="ion-margin"
          onClick={async () => {
            await getResults();
          }}
        >
          <IonIcon icon={searchOutline} /> Cerca distributori
        </IonButton>
      </>
    );
  }

  function PaginaRisultati(): JSX.Element {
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
          <IonIcon icon={searchOutline} /> Nuova ricerca
        </IonButton>

        <Risultati results={results} query={apiArgs} />
      </>
    );
  }

  return <>{results ? <PaginaRisultati /> : <Filtri />}</>;
}
