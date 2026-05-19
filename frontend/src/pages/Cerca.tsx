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

import "./Cerca.css";

import { queryPrezzi } from "../services/content.service";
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
  const tipoCarburante = "gasolio";
  const tipoImpianto = "stradale";
  const selfService = true;
  const lat = 43.1612526;
  const lon = 13.5929049;

  let [searchQuery, setSearchQuery] = useState("");

  const [prezzi, updatePrezzi] = useState<{ [key: string]: any }[]>([]);

  useEffect(() => {
    async function getPrezzi() {
      if (searchQuery === "") {
        return;
      }
      const raggio = Number(searchQuery);
      if (Number.isNaN(raggio)) {
        return;
      }
      const p = (
        await queryPrezzi({
          tipoCarburante: tipoCarburante,
          tipoImpianto: tipoImpianto,
          selfService: (selfService ? 1 : 0).toString(),
          lat: lat.toString(),
          lon: lon.toString(),
          raggio: raggio.toString(),
        })
      ).prezzi;
      (p as any).sort((a: any, b: any) => a.prezzo - b.prezzo);
      if (p) {
        updatePrezzi(p);
      }
    }
    getPrezzi();
  }, [searchQuery]);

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
            placeholder="Cerca impianti"
            searchIcon={locationOutline}
            onIonChange={(e) => {
              if (typeof e.detail.value === "string") {
                setSearchQuery(e.detail.value);
              }
            }}
          />
          <IonButton fill="outline">
            <IonIcon icon={locateOutline} />
          </IonButton>
          <IonButton fill="outline">
            <IonIcon icon={filterOutline} />
          </IonButton>
        </div>

        <DisplayPrezzi prezz={prezzi} />
      </IonContent>
    </IonPage>
  );
};

export default Cerca;
