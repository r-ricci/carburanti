import {
  IonList,
  IonItem,
  IonLabel,
  IonText,
  IonNote,
  IonCard,
  IonCardContent,
} from "@ionic/react";

export default function DisplayPrezzi({
  prezzi,
}: {
  prezzi: ResultType[] | undefined;
}) {
  let content = <></>;
  if (prezzi === undefined) {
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
                <div className="price-title">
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
    content = <h2 className="no-results">Nessun risultato</h2>;
  }

  return (
    <IonCard>
      <IonCardContent>{content}</IonCardContent>
    </IonCard>
  );
}
