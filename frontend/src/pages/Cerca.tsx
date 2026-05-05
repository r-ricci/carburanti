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
} from "@ionic/react";
import { useEffect, useState } from "react";

import "./Cerca.css";

import {
  listImpianti,
  listPrezzi,
  listBandiere,
  listCarburanti,
} from "../services/content.service";
import { filterOutline, locationOutline } from "ionicons/icons";

// TODO: sort
// TODO: sanitize values
// FIXME: why this gets called two times?
async function getResults(): Promise<{ [key: string]: any }[]> {
  const tipoCarburante = "gasolio";
  const selfService = true;
  const minLat = 0;
  const maxLat = 90;
  const minLon = 0;
  const maxLon = 90;

  const prezzi = await listPrezzi({
    filter:
      `(tipo='${tipoCarburante.toString()}' && ` +
      `self = ${selfService.toString()} && ` +
      `impianto.comune = 'FERMO' && ` +
      `impianto.lat >= ${minLat.toString()} && impianto.lat <= ${maxLat.toString()} && ` +
      `impianto.lon >= ${minLon.toString()} && impianto.lon <= ${maxLon.toString()}` +
      ")",
    expand: "impianto",
  });

  const impianti: { [key: string]: any } = {};
  for (const pr of prezzi) {
    const impId = pr.expand.impianto.id;
    if (!(impId in impianti)) {
      impianti[impId] = pr.expand.impianto;
      impianti[impId].prezzi = [];
    }
    impianti[impId].prezzi.push(pr);
    delete pr.impianto;
  }

  return Object.values(impianti);
}

function DisplayImpianti() {
  const [impianti, updateImpianti] = useState<{ [key: string]: any }[]>();

  useEffect(() => {
    async function getImpianti() {
      updateImpianti(await getResults());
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

const Cerca: React.FC = () => {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Ricerca impianti</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <div className="search-tools">
          <IonSearchbar
            enterKeyHint="search"
            inputMode="search"
            placeholder="Inserisci posizione"
            searchIcon={locationOutline}
          />
          <IonButton fill="outline">
            <IonIcon icon={filterOutline}></IonIcon>
          </IonButton>
        </div>

        <DisplayImpianti />
      </IonContent>
    </IonPage>
  );
};

export default Cerca;
