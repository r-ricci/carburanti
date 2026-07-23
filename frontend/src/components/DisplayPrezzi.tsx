import { IonList, IonItem, IonText, IonIcon } from "@ionic/react";

// import { Share } from "@capacitor/share";

import * as luxon from "luxon";

import {
  PricesQueryArgs,
  PricesResult,
  PricesResultData,
} from "../types/types";
import { navigateOutline } from "ionicons/icons";

// https://ionicframework.com/docs/angular/platform
//import { getPlatforms } from "@ionic/react";
//console.log(getPlatforms())

function getMapUrl(
  p: PricesResultData,
  src: { lat: number | null; lon: number | null; query: string | null },
): string {
  const dest = encodeURIComponent(`${p.lat},${p.lon}`);

  // https://developers.google.com/maps/documentation/urls/get-started#directions-action
  let url = `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${dest}`;

  if (src.query !== null) {
    url += `&origin=${encodeURIComponent(src.query)}`;
  } else if (src.lat !== null && src.lon !== null) {
    url += `&origin=${encodeURIComponent(`${src.lat},${src.lon}`)}`;
  }

  return url;
}

export default function DisplayPrezzi({
  results,
  query,
  placeQuery,
}: {
  results: PricesResult | null;
  query: PricesQueryArgs;
  placeQuery: string | null;
}) {
  if (results === null) {
    return <></>;
  }

  const metadata = results.metadata;
  const data = results.prices;

  if (data.length === 0) {
    return (
      <IonText className="ion-text-center">
        <h3>Nessun risultato</h3>
      </IonText>
    );
  }

  const time = luxon.DateTime.fromSeconds(metadata.extractionTime)
    .toLocal()
    .toFormat("EEE dd MMM y HH:mm", { locale: "it" });

  data.sort((a, b) => a.prezzo - b.prezzo);

  return (
    <>
      <IonText className="ion-text-center" color="medium">
        <p>Prezzi aggiornati a {time}</p>
      </IonText>
      <IonList>
        {data.map((pr, i) => {
          const unit = pr.tipoCarburante === "metano" ? "kg" : "l";
          return (
            <IonItem key={i}>
              <div className="ion-display-flex ion-flex-column ion-flex-grow-1 ion-margin-vertical">
                <div className="ion-display-flex">
                  <IonText
                    color="dark"
                    style={{ "font-weight": "bolder" } as React.CSSProperties}
                  >
                    {(pr.prezzo / 1000).toFixed(3)} €/{unit}
                  </IonText>
                  <span className="ion-flex-grow-1" />
                  <IonText color="dark">
                    {pr.bandiera}, {Math.round(pr.distanza / 1000)} km
                  </IonText>
                </div>
                <div className="ion-display-flex ion-align-items-center">
                  <div>
                    <span>
                      <IonText color="dark">{pr.descCarburante}</IonText>
                      <IonText color="medium">{` (${pr.selfService ? "Self" : "Servito"})`}</IonText>
                    </span>
                    <div className="ion-margin-top">
                      <IonText color="medium">{`${pr.gestore}`}</IonText>
                      <br />
                      <IonText color="medium">
                        {pr.indirizzo}, {pr.comune}
                      </IonText>
                    </div>
                  </div>
                  <span className="ion-flex-grow-1" />
                  <a
                    style={
                      {
                        "text-wrap": "nowrap",
                        border: "thin solid",
                        "border-radius": "0.5em",
                        padding: "0.5em",
                      } as React.CSSProperties
                    }
                    href={getMapUrl(pr, {
                      lat: query.lat,
                      lon: query.lon,
                      query: placeQuery,
                    })}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Mappa
                    <IonIcon icon={navigateOutline} />
                  </a>
                </div>
              </div>
            </IonItem>
          );
        })}
      </IonList>
      {data.length === metadata.limit ? (
        <IonText className="ion-text-center">
          <p>Sono visualizzati solo i primi {metadata.limit} risultati.</p>
        </IonText>
      ) : (
        <></>
      )}
    </>
  );
}
