import {
  IonList,
  IonItem,
  IonLabel,
  IonText,
  IonNote,
  IonCard,
  IonCardContent,
} from "@ionic/react";

import { ResultType } from "../types/types";

export default function DisplayPrezzi({
  prezzi,
}: {
  prezzi: ResultType[] | null;
}) {
  let content = <></>;
  if (prezzi === null) {
    return content;
  }

  if (prezzi.length > 0) {
    content = (
      <IonList>
        {prezzi.map((pr, i) => {
          const unit = pr.tipoCarburante === "metano" ? "kg" : "l";
          return (
            <IonItem key={i}>
              <IonLabel>
                <div className="ion-display-flex">
                  <IonText>
                    <strong>
                      {pr.prezzo} €/{unit}
                    </strong>
                  </IonText>
                  <hr />
                  <IonText>
                    {pr.bandiera}, {Number((pr.distanza * 100).toPrecision(2))}{" "}
                    km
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
