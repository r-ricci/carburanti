import { type useIonToast } from "@ionic/react";

type toastFuncType = ReturnType<typeof useIonToast>[0];
type toastOptions = Partial<Parameters<toastFuncType>[0]>;

export async function showToast(
    toastFunc: toastFuncType,
    options: toastOptions = {},
): Promise<void> {
    return await toastFunc({
        buttons: ["OK"],
        swipeGesture: "vertical",
        layout: "stacked",
        keyboardClose: true,
        ...options,
    });
}

export async function showWarnToast(
    toastFunc: toastFuncType,
    message: string,
    options: toastOptions = {},
): Promise<void> {
    return await showToast(toastFunc, {
        color: "warning",
        duration: 3000,
        ...options,
        message,
    });
}

export async function showErrToast(
    toastFunc: toastFuncType,
    message: string,
    options: toastOptions = {},
): Promise<void> {
    return await showToast(toastFunc, {
        color: "danger",
        duration: 5000,
        header: "ERRORE",
        ...options,
        message,
    });
}
