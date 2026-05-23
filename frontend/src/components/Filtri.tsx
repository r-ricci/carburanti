import { useState } from "react";
import {
  IonList,
  IonItem,
  IonRadioGroup,
  IonRadio,
  IonCheckbox,
  IonRange,
} from "@ionic/react";

export default function Filtri({
  apiArgsHook,
}: {
  apiArgsHook: ReturnType<typeof useState<QueryArgsType>>;
}) {
  const [apiArgs, setApiArgs] = apiArgsHook;
  if (apiArgs === undefined || setApiArgs === undefined) {
    return;
  }

  return (
    <IonList className="ion-padding">
      <IonItem>
        <IonRadioGroup
          value={apiArgs.tipoImpianto}
          onIonChange={(e) => {
            setApiArgs({ ...apiArgs, tipoImpianto: e.detail.value });
          }}
        >
          <IonRadio value="stradale">Stradale</IonRadio>
          <IonRadio value="autostradale">Autostradale</IonRadio>
        </IonRadioGroup>
      </IonItem>

      <IonItem>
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
      </IonItem>

      <IonItem>
        <div>
          <IonCheckbox>Self</IonCheckbox>
          <IonCheckbox>Servito</IonCheckbox>
        </div>
      </IonItem>

      <IonItem>
        <IonRange
          min={0}
          max={50}
          value={apiArgs.raggio}
          onIonInput={(e) => {
            setApiArgs({ ...apiArgs, raggio: Number(e.detail.value) });
          }}
        >
          <div slot="label">Distanza ({apiArgs.raggio} km)</div>
        </IonRange>
      </IonItem>
    </IonList>
  );
}
