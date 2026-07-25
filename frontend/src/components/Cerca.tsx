import { Dispatch, JSX, SetStateAction, useState } from "react";
import {
  IonButton,
  IonSearchbar,
  IonIcon,
  IonItem,
  IonList,
  IonRadio,
  IonRadioGroup,
  IonRange,
  IonText,
  IonGrid,
} from "@ionic/react";
import { locationOutline, searchOutline } from "ionicons/icons";
import { PricesQueryArgs, PricesResult } from "../types/types";

export default function Cerca({
  apiArgsState,
  resultsState,
}: {
  apiArgsState: [PricesQueryArgs, Dispatch<SetStateAction<PricesQueryArgs>>];
  resultsState: [PricesResult, Dispatch<SetStateAction<PricesResult>>];
}): JSX.Element {
  const [apiArgs, setApiArgs] = apiArgsState;
  const [results, setResults] = resultsState;

  let tmpLocString: string = "";
  let tmpLocResolved: boolean = false;

  const [tmpRaggio, setTmpRaggio] = useState(
    Math.round(apiArgs.raggio! / 1000),
  );

  return (
    <>
      <IonList className="ion-padding">
        <IonItem>
          <IonGrid>
            <IonSearchbar
              enterKeyHint="search"
              inputMode="search"
              placeholder="Luogo (città, indirizzo, ...)"
              searchIcon={locationOutline}
              onIonInput={(e) => {
                if (typeof e.detail.value === "string") {
                  tmpLocString = e.detail.value;
                  tmpLocResolved = false;
                }
              }}
              onIonChange={async (e) => {
                if (e.detail.value) {
                  await resolveAddress(e.detail.value);
                  tmpLocResolved = true;
                }
              }}
            />
            <IonText>
              Luogo corrente:{" "}
              {/*currentLocation
                  ? currentLocation.display_name
                  : "non impostato"*/}
            </IonText>
          </IonGrid>
        </IonItem>

        <IonItem>
          <IonGrid>
            <IonRadioGroup
              value={apiArgs.tipoCarburante}
              onIonChange={(e) => {
                setApiArgs({ ...apiArgs, tipoCarburante: e.detail.value });
              }}
            >
              <IonRadio value="benzina">Benzina</IonRadio>
              <IonRadio value="gasolio">Gasolio</IonRadio>
              <IonRadio value="metano">Metano</IonRadio>
              <IonRadio value="gpl">GPL</IonRadio>
              <IonRadio value="hvo">HVO</IonRadio>
            </IonRadioGroup>
          </IonGrid>
        </IonItem>

        <IonItem>
          <IonGrid>
            <IonRadioGroup
              value={String(apiArgs.selfService ?? "")}
              onIonChange={(e) => {
                setApiArgs({
                  ...apiArgs,
                  selfService: e.detail.value === "" ? null : e.detail.value,
                });
              }}
            >
              <IonRadio value="false">Solo servito</IonRadio>
              <IonRadio value="true">Solo self</IonRadio>
              <IonRadio value="">Self e servito</IonRadio>
            </IonRadioGroup>
          </IonGrid>
        </IonItem>

        <IonItem>
          <IonGrid>
            <IonRadioGroup
              value={apiArgs.tipoImpianto}
              onIonChange={(e) => {
                setApiArgs({ ...apiArgs, tipoImpianto: e.detail.value });
              }}
            >
              <IonRadio value="stradale">Stradale</IonRadio>
              <IonRadio value="autostradale">Autostradale</IonRadio>
            </IonRadioGroup>
          </IonGrid>
        </IonItem>

        <IonItem>
          <IonGrid>
            <IonText>Distanza massima: {tmpRaggio} km</IonText>
            <IonRange
              min={0}
              max={50}
              value={tmpRaggio}
              onIonInput={(e) => {
                setTmpRaggio(Number(e.detail.value));
              }}
              onIonChange={(e) => {
                setApiArgs({
                  ...apiArgs,
                  raggio: Number(e.detail.value) * 1000,
                });
              }}
            ></IonRange>
          </IonGrid>
        </IonItem>
      </IonList>

      <IonButton
        expand="block"
        className="ion-margin"
        target="_self"
        routerDirection="forward"
        href="/risultati"
        onClick={async () => {
          if (!tmpLocResolved) {
            await resolveAddress(tmpLocString);
            tmpLocResolved = true;
          }
          if (currentLocation) {
            await searchPrices();
          }
        }}
      >
        <IonIcon icon={searchOutline} /> Cerca distributori
      </IonButton>
    </>
  );
}
