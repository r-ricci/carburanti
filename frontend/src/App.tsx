import { JSX, useState } from "react";
import { Redirect, Route } from "react-router-dom";
import { IonApp, IonRouterOutlet, setupIonicReact } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";

/* Core CSS required for Ionic components to work properly */
import "@ionic/react/css/core.css";

/* Basic CSS for apps built with Ionic */
import "@ionic/react/css/normalize.css";
import "@ionic/react/css/structure.css";
import "@ionic/react/css/typography.css";

/* Optional CSS utils that can be commented out */
import "@ionic/react/css/padding.css";
import "@ionic/react/css/float-elements.css";
import "@ionic/react/css/text-alignment.css";
import "@ionic/react/css/text-transformation.css";
import "@ionic/react/css/flex-utils.css";
import "@ionic/react/css/display.css";

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * For more info, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

/* import '@ionic/react/css/palettes/dark.always.css'; */
/* import '@ionic/react/css/palettes/dark.class.css'; */
import "@ionic/react/css/palettes/dark.system.css";

/* Theme variables */
import "./theme/variables.css";

/* custom components */
import { PricesQueryArgs, PricesResult } from "./types/types";
import PageTemplate from "./components/PageTemplate";
import Cerca from "./components/Cerca";
import Risultati from "./components/Risultati";

const env = import.meta.env;

if (env.PROD) {
  console.log = () => {};
}

setupIonicReact({ mode: "ios" });

export default function App(): JSX.Element {
  const apiArgsState = useState<PricesQueryArgs>({
    tipoImpianto: "stradale",
    tipoCarburante: "benzina",
    raggio: 10000,
    selfService: null,
    lat: null,
    lon: null,
    maxAge: 7 * 24 * 3600,
  });

  const resultsState = useState<PricesResult | null>(null);

  return (
    <IonApp>
      <IonReactRouter>
        <IonRouterOutlet>
          <Route exact path="/cerca">
            <PageTemplate>
              <Cerca apiArgsState={apiArgsState} resultsState={resultsState} />
            </PageTemplate>
          </Route>
          <Route exact path="/risultati">
            <PageTemplate>
              <Risultati results={resultsState[0]} />
            </PageTemplate>
          </Route>
          <Route exact path="/">
            <Redirect to="/cerca" />
          </Route>
        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
}
