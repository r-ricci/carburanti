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

import {
  listImpianti,
  listPrezzi,
  listBandiere,
  listCarburanti,
} from "../services/content.service";
import { filterOutline, locateOutline, locationOutline } from "ionicons/icons";

// TODO: sanitize values
// TODO: liter as unit except for methane
// XXX: why this gets called two times?
function DisplayPrezzi() {
  const tipoCarburante = "gasolio";
  const selfService = true;
  const minLat = 0;
  const maxLat = 90;
  const minLon = 0;
  const maxLon = 90;

  const [prezzi, updatePrezzi] = useState<{ [key: string]: any }[]>();

  useEffect(() => {
    async function getPrezzi() {
      const p = await listPrezzi({
        filter:
          `(tipo='${tipoCarburante.toString()}' && ` +
          `self = ${selfService.toString()} && ` +
          `impianto.comune = 'FERMO' && ` +
          `impianto.lat >= ${minLat.toString()} && impianto.lat <= ${maxLat.toString()} && ` +
          `impianto.lon >= ${minLon.toString()} && impianto.lon <= ${maxLon.toString()}` +
          ")",
        expand: "impianto",
      });
      p.sort((a, b) => a.prezzo - b.prezzo);
      updatePrezzi(p);
    }
    getPrezzi();
  }, []);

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
                    <IonText>{pr.expand.impianto.bandiera}</IonText>
                  </div>
                  <IonNote>{pr.descrizione}</IonNote>
                  <br />
                  <IonNote>
                    {pr.expand.impianto.indirizzo}, {pr.expand.impianto.comune}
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
          />
          <IonButton fill="outline">
            <IonIcon icon={locateOutline} />
          </IonButton>
          <IonButton fill="outline">
            <IonIcon icon={filterOutline} />
          </IonButton>
        </div>

        <DisplayPrezzi />
      </IonContent>
    </IonPage>
  );
};

export default Cerca;
