import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./store.js";

/**
 * Hook tipado para despachar acciones y thunks contra el store de la aplicación.
 */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();

/**
 * Hook tipado para seleccionar datos del estado global de Redux.
 */
export const useAppSelector = useSelector.withTypes<RootState>();
