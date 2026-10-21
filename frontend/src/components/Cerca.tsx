import { type JSX, useEffect, useRef, useState } from "react";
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
    IonContent,
    IonPage,
    IonHeader,
    IonTitle,
    IonToolbar,
} from "@ionic/react";
import { locationOutline, searchOutline } from "ionicons/icons";
import { Geolocation } from "@capacitor/geolocation";

import type { PricesQueryArgs, PricesResult } from "../types/types";
import {
    type NominatimPlace,
    addressToCoords,
    pricesEndpoint,
} from "../services/content.service";
import Risultati from "./Risultati";
import { showErrToast, showWarnToast } from "../utils/toasts";

// TODO: maybe use redux ? and split across multiple pages

export default function Cerca(): JSX.Element {
    const apiArgs: PricesQueryArgs = {
        tipoImpianto: "stradale",
        tipoCarburante: "benzina",
        raggio: 10000,
        selfService: null,
        lat: null,
        lon: null,
        maxAge: 7 * 24 * 3600,
    };

    const [currentLocation, setCurrentLocation] =
        useState<NominatimPlace | null>(null);

    const [currentRaggio, setCurrentRaggio] = useState(apiArgs.raggio!);
    const [currentTipoCarburante, setCurrentTipoCarburante] = useState(
        apiArgs.tipoCarburante!,
    );
    const [currentSelfService, setCurrentSelfService] = useState(
        apiArgs.selfService,
    );
    const [currentTipoImpianto, setCurrentTipoImpianto] = useState(
        apiArgs.tipoImpianto!,
    );

    const [results, setResults] = useState<PricesResult | null>(null);

    const contentRef = useRef<HTMLIonContentElement>(null);

    async function getPosition(): Promise<void> {
        const pos = await Geolocation.getCurrentPosition({
            enableHighAccuracy: false,
            enableLocationFallback: true,
            maximumAge: 60000,
        });

        setCurrentLocation({
            display_name: `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`,
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
        });
    }

    useEffect(() => {
        getPosition();
    }, []);

    function Filtri(): JSX.Element {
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
            Math.round(currentRaggio / 1000),
        );

        // used by the search button to exit early without sending the query if the location is being resolved.
        // when the location string is modified but not submitted and the search button is pressed,
        // both events fire at the same time and, without this variable, the results refer to the old location
        // TODO (if possible): do not trigger ion-change when focus is lost
        const resolvingLocation = useRef<boolean>(false);

        const [locNotFoundToast] = useIonToast();
        const [locMissingToast] = useIonToast();
        const [unexpectedErrToast] = useIonToast();

        contentRef.current?.scrollToTop();
        return (
            <>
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
                                        setCurrentLocation(
                                            await resolveAddress(
                                                e.detail.value,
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
                                {currentLocation
                                    ? currentLocation.display_name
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
                                    setCurrentRaggio(
                                        Number(e.detail.value) * 1000,
                                    );
                                }}
                            ></IonRange>
                        </IonGrid>
                    </IonItem>

                    <IonItem>
                        <IonGrid>
                            <IonRadioGroup
                                value={currentTipoCarburante}
                                onIonChange={(e) => {
                                    if (!e.detail.value) {
                                        return;
                                    }
                                    setCurrentTipoCarburante(
                                        e.detail.value as any,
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
                                value={String(currentSelfService ?? "")}
                                onIonChange={(e) => {
                                    switch (e.detail.value) {
                                        case "0":
                                            setCurrentSelfService(0);
                                            break;
                                        case "1":
                                            setCurrentSelfService(1);
                                            break;
                                        default:
                                            setCurrentSelfService(null);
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
                                value={currentTipoImpianto}
                                onIonChange={(e) => {
                                    if (typeof e.detail.value !== "string") {
                                        return;
                                    }
                                    switch (e.detail.value) {
                                        case "stradale":
                                            setCurrentTipoImpianto("stradale");
                                            break;
                                        case "autostradale":
                                            setCurrentTipoImpianto(
                                                "autostradale",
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
                        if (resolvingLocation.current || !currentLocation) {
                            showWarnToast(
                                locMissingToast,
                                "Area di ricerca non impostata",
                            );
                            return;
                        }
                        apiArgs.tipoImpianto = currentTipoImpianto;
                        apiArgs.tipoCarburante = currentTipoCarburante;
                        apiArgs.raggio = currentRaggio;
                        apiArgs.selfService = currentSelfService;
                        apiArgs.lat = currentLocation.lat;
                        apiArgs.lon = currentLocation.lon;

                        let res;
                        try {
                            res = await pricesEndpoint(apiArgs);
                        } catch (err: any) {
                            showErrToast(unexpectedErrToast, err.message);
                            throw err;
                        }
                        setResults(res);
                    }}
                >
                    <IonIcon icon={searchOutline} /> Cerca distributori
                </IonButton>
            </>
        );
    }

    function PaginaRisultati(): JSX.Element {
        contentRef.current?.scrollToTop();
        return (
            <>
                <IonButton
                    fill="outline"
                    expand="block"
                    className="ion-margin"
                    size="small"
                    onClick={() => {
                        setResults(null);
                    }}
                >
                    <IonIcon icon={searchOutline} /> Nuova ricerca
                </IonButton>

                <Risultati results={results} />
            </>
        );
    }

    return (
        <IonPage>
            <IonHeader>
                <IonToolbar>
                    <IonTitle>Prezzi carburanti</IonTitle>
                </IonToolbar>
            </IonHeader>

            <IonContent ref={contentRef}>
                <div>{results ? <PaginaRisultati /> : <Filtri />}</div>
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
                            La funzionalità di georeferenziazione della barra di
                            ricerca utilizza un servizio fornito da{" "}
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
                {/* on recent android versions, if the navigation buttons are used,
          the button bar is semi-transparent and is displayed over the content, covering it.
          using a footer toolbar solves this, but i don't want to reduce the actual content size.
          i wasn't able to find a way to solve this, so i manually set a large bottom margin.
          this way the navigation bar only covers empty space.
          it looks like that apps targeting modern sdks can actually set the correct parameters
          in order to make edge-to-edge work correctly, but currently ionic still uses the deprecated
          parameters which no longer work. */}
                <div
                    style={{ "margin-bottom": "20%" } as React.CSSProperties}
                />
            </IonContent>
        </IonPage>
    );
}
