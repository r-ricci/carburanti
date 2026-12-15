import { JSX } from "react";
import { Route, BrowserRouter, Switch } from "react-router-dom";
import { IonApp, IonContent, IonPage, setupIonicReact } from "@ionic/react";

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
import Cerca from "./components/Cerca";
import Risultati from "./components/Risultati";
import Footer from "./components/Footer";

setupIonicReact({ mode: "ios" });

export default function App(): JSX.Element {
    return (
        <IonApp>
            <BrowserRouter>
                <IonPage>
                    <IonContent>
                        <Switch>
                            <Route exact path="/" component={Cerca} />
                            <Route
                                exact
                                path="/risultati"
                                component={Risultati}
                            />
                        </Switch>
                        <Footer />
                    </IonContent>
                </IonPage>
            </BrowserRouter>
        </IonApp>
    );
}
