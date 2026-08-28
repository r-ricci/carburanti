import { type useIonToast } from "@ionic/react";

type toastFuncType = ReturnType<typeof useIonToast>[0];
type toastOptions = Partial<Parameters<toastFuncType>[0]>;

export const defaultToastOptions: Readonly<toastOptions> = {
  buttons: ["OK"],
  swipeGesture: "vertical",
  layout: "stacked",
};

export const warnToastOptions: Readonly<toastOptions> = {
  ...defaultToastOptions,
  color: "warning",
  duration: 3000,
};

export const errToastOptions: Readonly<toastOptions> = {
  ...defaultToastOptions,
  color: "danger",
  duration: 5000,
};

export async function showToast(
  toastFunc: toastFuncType,
  options: toastOptions = {},
): Promise<void> {
  return await toastFunc({ ...defaultToastOptions, ...options });
}
