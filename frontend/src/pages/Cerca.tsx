import {
  IonButton,
  IonContent,
  IonHeader,
  IonList,
  IonItem,
  IonPage,
  IonSearchbar,
  IonTitle,
  IonToolbar,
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
import { filterOutline, locateOutline, locationOutline } from "ionicons/icons";

/// <reference path="../types/types.d.ts" />

// TODO: sanitize values
// TODO: liter as unit except for methane
function DisplayPrezzi({ prezz }: { prezz: { [key: string]: any }[] }) {
  if (!prezz || prezz.length == 0) {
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
          {prezz.map((pr, i) => {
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
                </IonLabel>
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

  const [skipGetResults, setSkipGetResults] = useState(true);
  useEffect(() => {
    async function getResults() {
      if (skipGetResults) {
        setSkipGetResults(false);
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
        <div className="search-tools">
          <IonSearchbar
            enterKeyHint="search"
            inputMode="search"
            placeholder="Cerca indirizzo"
            searchIcon={locationOutline}
            onIonChange={async (e) => {
              if (typeof e.detail.value === "string") {
                console.log("resolving address");
                const addresses = await searchAddress(e.detail.value);
                console.log("resolved address");
                if (addresses.length > 0) {
                  const lat = (addresses[0] as any).lat;
                  const lon = (addresses[0] as any).lon;
                  setApiArgs({ ...apiArgs, lat: lat, lon: lon });
                }
              }
            }}
          />
          <IonButton fill="outline">
            <IonIcon icon={filterOutline} />
          </IonButton>
          <IonButton
            fill="outline"
            onClick={() => {
              getPosition();
            }}
          >
            <IonIcon icon={locateOutline} />
          </IonButton>
        </div>

        <DisplayPrezzi prezz={results} />
      </IonContent>
    </IonPage>
  );
};

export default Cerca;
