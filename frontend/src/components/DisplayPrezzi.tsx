import {
  IonList,
  IonItem,
  IonLabel,
  IonText,
  IonNote,
  IonCard,
  IonCardContent,
} from "@ionic/react";

import * as luxon from "luxon";

import { PricesResult } from "../types/types";

export default function DisplayPrezzi({
  results,
}: {
  results: PricesResult | null;
}) {
  let content = <></>;
  if (results === null) {
    return content;
  }

  const metadata = results.metadata;
  const time: string = luxon.DateTime.fromSeconds(metadata.extractionTime)
    .toLocal()
    .toFormat("y-LL-dd HH:mm");

  const data = results.prices;
  data.sort((a, b) => a.prezzo - b.prezzo);

  if (data.length > 0) {
    content = (
      <>
        <h2 className="ion-margin ion-text-center">
          Prezzi aggiornati al {time}
        </h2>
        <IonList>
          {data.map((pr, i) => {
            const unit = pr.tipoCarburante === "metano" ? "kg" : "l";
            return (
              <IonItem key={i}>
                <IonLabel>
                  <div className="ion-display-flex">
                    <IonText>
                      <strong>
                        {pr.prezzo / 1000} €/{unit}
                      </strong>
                    </IonText>
                    <hr />
                    <IonText>
                      {pr.bandiera},{" "}
                      {Number((pr.distanza / 1000).toPrecision(2))} km
                    </IonText>
                  </div>
                  <IonNote>{`${pr.descCarburante} (${pr.selfService ? "Self" : "Servito"})`}</IonNote>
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
      </>
    );
  } else {
    content = <h2 className="ion-text-center">Nessun risultato</h2>;
  }

  return (
    <IonCard>
      <IonCardContent>{content}</IonCardContent>
    </IonCard>
  );
}
