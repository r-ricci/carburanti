import type { JSX } from "react";
import { IonList, IonItem, IonText, IonIcon, IonButton } from "@ionic/react";
import { navigateOutline } from "ionicons/icons";

// import { Share } from "@capacitor/share";

import * as luxon from "luxon";

import type { PricesResult } from "../types/types";

// https://ionicframework.com/docs/angular/platform
//import { getPlatforms } from "@ionic/react";
//console.log(getPlatforms())

function getMapUrl(dst: { lat: number; lon: number }): string {
    const dstStr = encodeURIComponent(`${dst.lat},${dst.lon}`);

    // https://developers.google.com/maps/documentation/urls/get-started#directions-action
    return `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${dstStr}`;
}

function ListaRisultati({ results }: { results: PricesResult }): JSX.Element {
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
                    const selfString: string = (function () {
                        switch (pr.selfService) {
                            case 0:
                                return "Servito";
                            case 1:
                                return "Self";
                            case null:
                                return "Self/Servito";
                        }
                    })();
                    return (
                        <IonItem key={i}>
                            <div className="ion-display-flex ion-flex-column ion-flex-grow-1 ion-margin-vertical">
                                <div className="ion-display-flex">
                                    <IonText
                                        color="dark"
                                        style={
                                            {
                                                "font-weight": "bolder",
                                            } as React.CSSProperties
                                        }
                                    >
                                        {pr.bandiera}
                                    </IonText>
                                    <span className="ion-flex-grow-1" />
                                    <IonText color="dark">
                                        <IonText
                                            style={
                                                {
                                                    "font-weight": "bolder",
                                                } as React.CSSProperties
                                            }
                                        >
                                            {`${(pr.prezzo / 1000).toFixed(3)} €/${unit}`}
                                        </IonText>
                                        <IonText>
                                            {`, ${Math.round(pr.distanza / 1000)} km`}
                                        </IonText>
                                    </IonText>
                                </div>
                                <div className="ion-display-flex ion-align-items-center">
                                    <div>
                                        <IonText color="dark">
                                            {`${pr.descCarburante} – ${selfString}`}
                                        </IonText>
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
                                        href={getMapUrl({
                                            lat: pr.lat,
                                            lon: pr.lon,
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
                    <p>
                        Sono visualizzati solo i primi {metadata.limit}{" "}
                        risultati.
                    </p>
                </IonText>
            ) : (
                <></>
            )}
        </>
    );
}

function NessunRisultato(): JSX.Element {
    return (
        <IonText className="ion-text-center ion-margin">
            <h3>Nessun risultato</h3>
        </IonText>
    );
}

export default function Risultati({
    results,
}: {
    results: PricesResult | null;
}): JSX.Element {
    if (results && results.prices.length > 0) {
        return <ListaRisultati results={results} />;
    }

    return <NessunRisultato />;
}
