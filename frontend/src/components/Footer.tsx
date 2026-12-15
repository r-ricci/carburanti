import { type JSX } from "react";
import { IonText } from "@ionic/react";

export default function Footer(): JSX.Element {
    return (
        <div
            className="ion-text-center ion-margin"
            style={{ "font-size": "smaller" } as React.CSSProperties}
        >
            <hr />
            <IonText>
                <p>
                    Dati sui carburanti forniti dal{" "}
                    <a
                        rel="noreferrer"
                        href="https://www.mimit.gov.it/it/open-data/elenco-dataset/carburanti-prezzi-praticati-e-anagrafica-degli-impianti"
                    >
                        Ministero delle Imprese e del Made in Italy
                    </a>{" "}
                    con licenza{" "}
                    <a
                        rel="noreferrer"
                        href="https://www.dati.gov.it/content/italian-open-data-license-v20"
                        className="ion-text-nowrap"
                    >
                        IODL 2.0
                    </a>
                    .
                </p>
                <p>
                    La funzionalità di georeferenziazione della barra di ricerca
                    utilizza un servizio fornito da{" "}
                    <a
                        rel="noreferrer"
                        href="https://www.openstreetmap.org/copyright"
                    >
                        OpenStreetMap
                    </a>{" "}
                    (
                    <a
                        rel="noreferrer"
                        href="https://osmfoundation.org/wiki/Privacy_Policy"
                    >
                        Privacy Policy
                    </a>
                    ).
                </p>
                <p>
                    <a rel="noreferrer" href="/privacy.html">
                        Privacy Policy di questo servizio
                    </a>
                    .
                </p>
            </IonText>
        </div>
    );
}
