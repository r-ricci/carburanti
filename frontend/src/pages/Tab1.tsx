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
  IonCardTitle,
  IonText,
  IonNote,
} from "@ionic/react";
import { useEffect, useState } from "react";

import "./Tab1.css";

import {
  PbTable,
  listImpianti,
  listPrezzi,
  listBandiere,
  listCarburanti,
} from "../services/content.service";

function DisplayImpianti() {
  const [impianti, updateImpianti] = useState<PbTable>();

  useEffect(() => {
    async function getImpianti() {
      updateImpianti(
        await listImpianti({
          filter: "(comune='FERMO')",
        }),
      );
    }
    getImpianti();
  }, []);

  if (!impianti || impianti.length == 0) {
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
          {impianti.map((el, i) => {
            return (
              <IonItem key={i}>
                <IonLabel>
                  <h2>{el.bandiera}</h2>
                  <IonNote>
                    {el.indirizzo}, {el.comune}
                  </IonNote>
                </IonLabel>
              </IonItem>
            );
          })}
        </IonList>
      </IonCardContent>
    </IonCard>
  );
}

const Tab1: React.FC = () => {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Ricerca impianti</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <div className="searchbar">
          <IonSearchbar
            enterKeyHint="search"
            inputMode="search"
            placeholder="Cerca impianti vicini"
          />
          <IonButton>Cerca</IonButton>
        </div>

        <DisplayImpianti />
      </IonContent>
    </IonPage>
  );
};

export default Tab1;
