import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../app/store";

import type { PricesQueryArgs } from "../../types/types";
import type { NominatimPlace } from "../../services/content.service";

export type FilterState = {
    queryArgs: PricesQueryArgs;
    nominatimPlace: NominatimPlace | null;
};

const initialState: FilterState = {
    queryArgs: {
        tipoImpianto: "stradale",
        tipoCarburante: "benzina",
        raggio: 10000,
        selfService: null,
        lat: null,
        lon: null,
        maxAge: 7 * 24 * 3600,
    },
    nominatimPlace: null,
};

export const filterSlice = createSlice({
    name: "filter",
    initialState,
    reducers: {
        setTipoCarburante: function (
            state,
            action: PayloadAction<PricesQueryArgs["tipoCarburante"]>,
        ) {
            state.queryArgs.tipoCarburante = action.payload;
        },

        setTipoImpianto: function (
            state,
            action: PayloadAction<PricesQueryArgs["tipoImpianto"]>,
        ) {
            state.queryArgs.tipoImpianto = action.payload;
        },

        setSelfService: function (
            state,
            action: PayloadAction<PricesQueryArgs["selfService"]>,
        ) {
            state.queryArgs.selfService = action.payload;
        },

        setLat: function (
            state,
            action: PayloadAction<PricesQueryArgs["lat"]>,
        ) {
            state.queryArgs.lat = action.payload;
        },

        setLon: function (
            state,
            action: PayloadAction<PricesQueryArgs["lon"]>,
        ) {
            state.queryArgs.lon = action.payload;
        },

        setRaggio: function (
            state,
            action: PayloadAction<PricesQueryArgs["raggio"]>,
        ) {
            state.queryArgs.raggio = action.payload;
        },

        setMaxAge: function (
            state,
            action: PayloadAction<PricesQueryArgs["maxAge"]>,
        ) {
            state.queryArgs.maxAge = action.payload;
        },

        setNominatimPlace: function (
            state,
            action: PayloadAction<NominatimPlace>,
        ) {
            state.nominatimPlace = action.payload;
        },
    },
});

export const filterActions = filterSlice.actions;

export const selectFilter = (state: RootState) => state.filter;

export default filterSlice.reducer;
