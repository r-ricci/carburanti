import { type JSX } from "react";
import { useHistory } from "react-router";
import {
    IonList,
    IonItem,
    IonText,
    IonIcon,
    IonButton,
    IonPage,
    IonContent,
} from "@ionic/react";
import { navigateOutline, searchOutline } from "ionicons/icons";

// import { Share } from "@capacitor/share";

import * as luxon from "luxon";

import type { PricesResult } from "../types/types";
import Footer from "./Footer";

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
                    const serviceString: string = (function () {
                        if (pr.self && pr.servito) {
                            return "Self/Servito";
                        }
                        if (pr.self) {
                            return "Self";
                        }
                        return "Servito";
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
                                            {`${pr.descCarburante} – ${serviceString}`}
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

export default function Risultati({
    location,
}: {
    location: any;
}): JSX.Element {
    const results: PricesResult | null = location.state.data;

    let content;
    if (results && results.prices.length > 0) {
        content = <ListaRisultati results={results} />;
    } else {
        content = (
            <IonText className="ion-text-center ion-margin">
                <h3>Nessun risultato</h3>
            </IonText>
        );
    }

    const history = useHistory();

    return (
        <IonPage>
            <IonContent>
                <IonButton
                    fill="outline"
                    expand="block"
                    className="ion-margin"
                    size="small"
                    onClick={() => {
                        history.push({ pathname: "/" });
                    }}
                >
                    <IonIcon icon={searchOutline} /> Nuova ricerca
                </IonButton>

                {content}
                <Footer />
            </IonContent>
        </IonPage>
    );
}
