import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import "./Tab1.css";
import { useState } from "react";

// FIXME

let [content, setContent] = useState("not set");

const Tab1: React.FC = () => {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Ricerca impianti</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <button
          onClick={() => {
            setContent("now it's set");
          }}
        >
          Button
        </button>
        <p>{content}</p>
      </IonContent>
    </IonPage>
  );
};

export default Tab1;
