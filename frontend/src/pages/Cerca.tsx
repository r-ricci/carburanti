import {
  IonButton,
  IonContent,
  IonList,
  IonItem,
  IonPage,
  IonSearchbar,
  IonLabel,
  IonCardContent,
  IonCard,
  IonNote,
  IonIcon,
  IonText,
  IonHeader,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import { JSX, useEffect, useState } from "react";
import { filterOutline, locationOutline, searchOutline } from "ionicons/icons";
import { Geolocation } from "@capacitor/geolocation";

import { queryPrezzi, searchAddress } from "../services/content.service";
/// <reference path="../types/types.d.ts" />

import "./Cerca.css";

const env = import.meta.env;

if (env.PROD) {
  console.log = () => {};
}

function DisplayPrezzi({ prezzi }: { prezzi: ResultType[] | undefined }) {
  if (prezzi === undefined) {
    return <></>;
  }

  let content: JSX.Element;
  if (prezzi.length > 0) {
    content = (
      <IonList>
        {prezzi.map((pr, i) => {
          const unit = pr.tipoCarburante === "metano" ? "kg" : "l";
          return (
            <IonItem key={i}>
              <IonLabel>
                <div className="price-title">
                  <IonText>
                    <strong>
                      {pr.prezzo} €/{unit}
                    </strong>
                  </IonText>
                  <hr />
                  <IonText>{pr.bandiera}</IonText>
                </div>
                <IonNote>{pr.descCarburante}</IonNote>
                <br />
                <IonNote>
                  {pr.indirizzo}, {pr.comune}
                </IonNote>
                <br />
              </IonLabel>
            </IonItem>
          );
        })}
      </IonList>
    );
  } else {
    content = <h2 className="no-results">Nessun risultato</h2>;
  }

  return (
    <IonCard>
      <IonCardContent>{content}</IonCardContent>
    </IonCard>
  );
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

  useEffect(() => {
    async function getResults() {
      if (!apiArgs.lat && !apiArgs.lon) {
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
  }, [apiArgs]);

  async function getPosition() {
    console.log("getting position");
    try {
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
    }
  }

  const [tmpSearchString, setTmpSearchString] = useState("");
  const [searchString, setSearchString] = useState("");

  useEffect(() => {
    async function changeCoords() {
      if (!searchString) {
        return;
      }
      console.log("resolving address");
      const addresses = await searchAddress(searchString);
      console.log("resolved address");
      if (addresses.length > 0) {
        const lat = (addresses[0] as { lat: number }).lat;
        const lon = (addresses[0] as { lon: number }).lon;
        setApiArgs({ ...apiArgs, lat: lat, lon: lon });
      }
    }
    changeCoords();
  }, [searchString]);

  useEffect(() => {
    getPosition();
  }, []);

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
              placeholder="Cerca luogo"
              searchIcon={locationOutline}
              onIonInput={(e) => {
                setTmpSearchString(e.detail.value ?? "");
              }}
              onIonChange={(e) => {
                setSearchString(e.detail.value ?? "");
              }}
            />
            <IonButton
              fill="solid"
              onClick={() => {
                setSearchString(tmpSearchString);
              }}
            >
              <IonIcon icon={searchOutline} />
            </IonButton>
          </div>
          <IonButton fill="outline" size="small">
            <IonIcon icon={filterOutline} />
            Filtri
          </IonButton>
        </div>

        <DisplayPrezzi prezzi={results} />
      </IonContent>
    </IonPage>
  );
};

export default Cerca;
