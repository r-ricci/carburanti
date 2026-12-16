import { configureStore } from "@reduxjs/toolkit";
import queryReducer from "../features/filter/filterSlice";

export const store = configureStore({
    reducer: {
        filter: queryReducer,
    },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export type AppStore = typeof store;
