import { JSX } from "react";
import {
  IonContent,
  IonPage,
  IonTitle,
  IonToolbar,
  IonText,
  IonHeader,
} from "@ionic/react";

export default function PageTemplate({
  children,
}: {
  children: JSX.Element;
}): JSX.Element {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Prezzi carburanti</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        {children}

        <hr />
        <div
          className="ion-text-center ion-margin"
          style={{ "font-size": "smaller" } as React.CSSProperties}
        >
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
              ) .
            </p>
            <p>
              <a rel="noreferrer" href="/privacy.html">
                Privacy Policy di questo servizio
              </a>
              .
            </p>
          </IonText>
        </div>
        {/* on recent android versions, if the navigation buttons are used,
          the button bar is semi-transparent and is displayed over the content, covering it.
          using a footer toolbar solves this, but i don't want to reduce the actual content size.
          i wasn't able to find a way to solve this, so i manually set a large bottom margin.
          this way the navigation bar only covers empty space.
          it looks like that apps targeting modern sdks can actually set the correct parameters
          in order to make edge-to-edge work correctly, but currently ionic still uses the deprecated
          parameters which no longer work. */}
        <div style={{ "margin-bottom": "20%" } as React.CSSProperties} />
      </IonContent>
    </IonPage>
  );
}
