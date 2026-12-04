import { configureStore } from "@reduxjs/toolkit";
import catalogoReducer from "./catalogo/catalogoSlice.js";

/**
 * Crea una instancia configurada del store de Redux de Feria Andina.
 */
export function crearStore() {
  return configureStore({
    reducer: {
      catalogo: catalogoReducer,
    },
  });
}

/**
 * Store principal de Redux de la aplicación.
 */
export const store = crearStore();

/**
 * Tipo raíz del estado global almacenado en Redux.
 */
export type RootState = ReturnType<typeof store.getState>;

/**
 * Tipo del despachador de acciones y thunks de Redux.
 */
export type AppDispatch = typeof store.dispatch;
