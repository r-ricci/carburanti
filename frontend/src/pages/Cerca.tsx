import {
  IonButton,
  IonContent,
  IonHeader,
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
} from "@ionic/react";
import { useEffect, useState } from "react";
import { Geolocation } from "@capacitor/geolocation";

import "./Cerca.css";

import { queryPrezzi, searchAddress } from "../services/content.service";
import { filterOutline, locationOutline, searchOutline } from "ionicons/icons";

/// <reference path="../types/types.d.ts" />

// TODO: sanitize values
// TODO: liter as unit except for methane
function DisplayPrezzi({ prezzi }: { prezzi: { [key: string]: any }[] }) {
  if (!prezzi || prezzi.length == 0) {
    return (
      <IonCard>
        <IonCardContent>
          <h2>Nessun risultato</h2>
        </IonCardContent>
      </IonCard>
    );
  }

  return (
    <IonCard>
      <IonCardContent>
        <IonList>
          {prezzi.map((pr, i) => {
            return (
              <IonItem key={i}>
                <IonLabel>
                  <div className="price-title">
                    <IonText>
                      <strong>{pr.prezzo} €/l</strong>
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
                </IonLabel>{" "}
              </IonItem>
            );
          })}
        </IonList>
      </IonCardContent>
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

  const [results, setResults] = useState<ResultType[]>([]);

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
        const lat = (addresses[0] as any).lat;
        const lon = (addresses[0] as any).lon;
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
      <IonContent>
        <div className="controls">
          <div className="search-bar">
            <IonSearchbar
              enterKeyHint="search"
              inputMode="search"
              placeholder="Cerca luogo"
              searchIcon={locationOutline}
              onIonInput={(e) => {
                if (e.detail.value) {
                  setTmpSearchString(e.detail.value);
                }
              }}
              onIonChange={(e) => {
                if (e.detail.value) {
                  setSearchString(e.detail.value);
                }
              }}
            />
            <IonButton
              fill="solid"
              onClick={() => {
                if (tmpSearchString) {
                  setSearchString(tmpSearchString);
                }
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
