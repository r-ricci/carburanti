import { type JSX, useRef, useState } from "react";
import { useHistory } from "react-router";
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
    useIonToast,
    IonPage,
    IonContent,
} from "@ionic/react";
import { locationOutline, searchOutline } from "ionicons/icons";

import { useAppSelector, useAppDispatch } from "../app/hooks";
import { filterActions } from "../features/filter/filterSlice";
import {
    type NominatimPlace,
    addressToCoords,
    pricesEndpoint,
} from "../services/content.service";
import { showErrToast, showWarnToast } from "../utils/toasts";
import Footer from "./Footer";

export default function Cerca(): JSX.Element {
    const filter = useAppSelector((state) => state.filter);
    const dispatch = useAppDispatch();

    class errLocNotFound extends Error {}
    async function resolveAddress(s: string): Promise<NominatimPlace> {
        let addresses;
        try {
            addresses = await addressToCoords(s);
        } catch (err: any) {
            showErrToast(unexpectedErrToast, err.message);
            throw err;
        }
        if (addresses.length === 0) {
            throw new errLocNotFound();
        }
        return addresses[0]!;
    }

    const [tmpRaggio, setTmpRaggio] = useState(
        Math.round(filter.queryArgs.raggio! / 1000),
    );

    // used by the search button to exit early without sending the query if the location is being resolved.
    // when the location string is modified but not submitted and the search button is pressed,
    // both events fire at the same time and, without this variable, the results refer to the old location
    // TODO (if possible): do not trigger ion-change when focus is lost
    const resolvingLocation = useRef<boolean>(false);

    const [locNotFoundToast] = useIonToast();
    const [locMissingToast] = useIonToast();
    const [unexpectedErrToast] = useIonToast();

    const history = useHistory();

    return (
        <IonPage>
            <IonContent>
                <IonList className="ion-padding">
                    <IonItem>
                        <IonGrid>
                            <IonSearchbar
                                enterKeyHint="search"
                                inputMode="search"
                                placeholder="Area di ricerca (città, indirizzo, ...)"
                                searchIcon={locationOutline}
                                onIonInput={(e) => {
                                    resolvingLocation.current = Boolean(
                                        e.detail.value,
                                    );
                                }}
                                onIonChange={async (e) => {
                                    try {
                                        resolvingLocation.current = true;
                                        if (
                                            typeof e.detail.value !==
                                                "string" ||
                                            !e.detail.value
                                        ) {
                                            return;
                                        }
                                        dispatch(
                                            filterActions.setNominatimPlace(
                                                await resolveAddress(
                                                    e.detail.value,
                                                ),
                                            ),
                                        );
                                    } catch (err: any) {
                                        if (err instanceof errLocNotFound) {
                                            showWarnToast(
                                                locNotFoundToast,
                                                `Luogo sconosciuto: ${e.detail.value}`,
                                            );
                                        } else {
                                            throw err;
                                        }
                                    } finally {
                                        resolvingLocation.current = false;
                                    }
                                }}
                            />
                            <IonText>
                                Area corrente:{" "}
                                {filter.nominatimPlace
                                    ? filter.nominatimPlace.display_name
                                    : "non impostata"}
                            </IonText>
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
                                    if (typeof e.detail.value !== "number") {
                                        return;
                                    }
                                    setTmpRaggio(Number(e.detail.value));
                                }}
                                onIonChange={(e) => {
                                    if (typeof e.detail.value !== "number") {
                                        return;
                                    }
                                    setTmpRaggio(Number(e.detail.value));
                                    dispatch(
                                        filterActions.setRaggio(
                                            tmpRaggio * 1000,
                                        ),
                                    );
                                }}
                            ></IonRange>
                        </IonGrid>
                    </IonItem>

                    <IonItem>
                        <IonGrid>
                            <IonRadioGroup
                                value={filter.queryArgs.tipoCarburante}
                                onIonChange={(e) => {
                                    if (!e.detail.value) {
                                        return;
                                    }
                                    dispatch(
                                        filterActions.setTipoCarburante(
                                            e.detail.value,
                                        ),
                                    );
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
                                value={String(
                                    filter.queryArgs.selfService ?? "",
                                )}
                                onIonChange={(e) => {
                                    switch (e.detail.value) {
                                        case "0":
                                            dispatch(
                                                filterActions.setSelfService(0),
                                            );
                                            break;
                                        case "1":
                                            dispatch(
                                                filterActions.setSelfService(1),
                                            );
                                            break;
                                        default:
                                            dispatch(
                                                filterActions.setSelfService(
                                                    null,
                                                ),
                                            );
                                    }
                                }}
                            >
                                <IonRadio value="0">Solo servito</IonRadio>
                                <IonRadio value="1">Solo self</IonRadio>
                                <IonRadio value="">Self e servito</IonRadio>
                            </IonRadioGroup>
                        </IonGrid>
                    </IonItem>

                    <IonItem>
                        <IonGrid>
                            <IonRadioGroup
                                value={filter.queryArgs.tipoImpianto}
                                onIonChange={(e) => {
                                    if (typeof e.detail.value !== "string") {
                                        return;
                                    }
                                    switch (e.detail.value) {
                                        case "stradale":
                                            dispatch(
                                                filterActions.setTipoImpianto(
                                                    "stradale",
                                                ),
                                            );
                                            break;
                                        case "autostradale":
                                            dispatch(
                                                filterActions.setTipoImpianto(
                                                    "autostradale",
                                                ),
                                            );
                                            break;
                                    }
                                }}
                            >
                                <IonRadio value="stradale">Stradale</IonRadio>
                                <IonRadio value="autostradale">
                                    Autostradale
                                </IonRadio>
                            </IonRadioGroup>
                        </IonGrid>
                    </IonItem>
                </IonList>

                <IonButton
                    expand="block"
                    className="ion-margin"
                    onClick={async () => {
                        if (
                            resolvingLocation.current ||
                            !filter.nominatimPlace
                        ) {
                            showWarnToast(
                                locMissingToast,
                                "Area di ricerca non impostata",
                            );
                            return;
                        }

                        let res;
                        try {
                            res = await pricesEndpoint({
                                ...filter.queryArgs,
                                lat: filter.nominatimPlace.lat,
                                lon: filter.nominatimPlace.lon,
                            });
                        } catch (err: any) {
                            showErrToast(unexpectedErrToast, err.message);
                            throw err;
                        }

                        history.push({
                            pathname: "/risultati",
                            state: { data: res },
                        });
                    }}
                >
                    <IonIcon icon={searchOutline} /> Cerca distributori
                </IonButton>
                <Footer />
            </IonContent>
        </IonPage>
    );
}
