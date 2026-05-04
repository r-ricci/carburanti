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
import { useEffect, useState } from "react";

function DisplayImpianti() {
  const [impianti, updateImpianti] = useState<{ [key: string]: string }[]>();

  useEffect(() => {
    async function getImpianti() {
      updateImpianti((await listImpianti()).items);
    }
    getImpianti();
  }, []);

  if (!impianti) {
    return <></>;
  }

  return (
    <>
      {impianti.map((el, i) => {
        return (
          <tr key={i}>
            <td>{el.gestore}</td>
            <td>{el.bandiera}</td>
            <td>{el.tipo}</td>
            <td>{el.nome}</td>
            <td>{el.indirizzo}</td>
            <td>{el.comune}</td>
            <td>{el.provincia}</td>
            <td>{el.lat}</td>
            <td>{el.lon}</td>
          </tr>
        );
      })}
    </>
  );
}

const Tab1: React.FC = () => {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Ricerca impianti</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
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
          <tbody>
            <DisplayImpianti />
          </tbody>
        </table>
      </IonContent>
    </IonPage>
  );
};

export default Tab1;
