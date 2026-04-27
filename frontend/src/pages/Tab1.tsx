import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import "./Tab1.css";
import {
  listImpianti,
  listPrezzi,
  listBandiere,
  listCarburanti,
} from "../services/content.service";

const Tab1: React.FC = () => {
  return (
    <IonPage>
      <table>
        <caption>
          <h1>
            <b>Impianti</b>
          </h1>
        </caption>
        <thead>
          <tr>
            <th>Gestore</th>
            <th>Bandiera</th>
            <th>Tipo</th>
            <th>Nome</th>
            <th>Indirizzo</th>
            <th>Comune</th>
            <th>Provincia</th>
            <th>Latitudine</th>
            <th>Longitudine</th>
          </tr>
        </thead>
      </table>
    </IonPage>
  );
};

console.log(await listImpianti());

export default Tab1;
