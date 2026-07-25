import { JSX } from "react";
import { IonList, IonItem, IonText, IonIcon, IonButton } from "@ionic/react";
import { navigateOutline, searchOutline } from "ionicons/icons";

// import { Share } from "@capacitor/share";

import * as luxon from "luxon";

import {
  PricesQueryArgs,
  PricesResult,
  PricesResultData,
} from "../types/types";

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

function NessunRisultato(): JSX.Element {
  return (
    <IonText className="ion-text-center ion-margin">
      <h3>Nessun risultato</h3>
    </IonText>
  );
}

function ListaRisultati({
  results,
  query,
  placeQuery,
}: {
  results: PricesResult;
  query: PricesQueryArgs;
  placeQuery: string | null;
}): JSX.Element {
  const metadata = results.metadata;
  const data = results.prices;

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
                  <IonButton
                    fill="outline"
                    href={getMapUrl(pr, {
                      lat: query.lat,
                      lon: query.lon,
                      query: placeQuery,
                    })}
                    rel="noreferrer external"
                    target="_blank"
                  >
                    Mappa <IonIcon icon={navigateOutline} />
                  </IonButton>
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

export default function Risultati({
  results,
  query,
  placeQuery,
}: {
  results: PricesResult | null;
  query: PricesQueryArgs;
  placeQuery: string | null;
}): JSX.Element {
  let content: JSX.Element;

  if (results && results.prices.length > 0) {
    content = (
      <ListaRisultati results={results} query={query} placeQuery={placeQuery} />
    );
  } else {
    content = <NessunRisultato />;
  }

  return (
    <>
      <IonButton
        fill="outline"
        expand="block"
        className="ion-margin"
        size="small"
        target="_self"
        href="/cerca"
        routerDirection="root"
      >
        <IonIcon icon={searchOutline} /> Nuova ricerca
      </IonButton>

      {content}
    </>
  );
}
