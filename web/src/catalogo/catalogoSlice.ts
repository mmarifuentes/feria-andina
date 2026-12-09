import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { ErrorApi, listarProductosApi } from "../api/cliente.js";
import type { Producto } from "../types.js";

/**
 * Estados posibles del ciclo de carga del catálogo de productos.
 */
export type EstadoCatalogo = "inicial" | "cargando" | "listo" | "error";

/**
 * Forma del estado administrado por el slice `catalogo`.
 */
export interface EstadoSliceCatalogo {
  productos: Producto[];
  estado: EstadoCatalogo;
  error: string | null;
}

const estadoInicial: EstadoSliceCatalogo = {
  productos: [],
  estado: "inicial",
  error: null,
};

/**
 * Valida que el objeto recibido tenga la estructura mínima esperada de un `Producto`.
 */
function esProducto(valor: unknown): valor is Producto {
  if (typeof valor !== "object" || valor === null) {
    return false;
  }

  const candidato = valor as Record<string, unknown>;
  return (
    typeof candidato.id === "number" &&
    typeof candidato.nombre === "string" &&
    typeof candidato.precio === "number" &&
    typeof candidato.stock === "number" &&
    typeof candidato.categoria === "string"
  );
}

/**
 * Thunk asíncrono que consulta el listado de productos activos de una cooperativa
 * mediante `GET http://localhost:3001/api/productos?cooperativaId=...`.
 */
export const cargarProductos = createAsyncThunk<
  Producto[],
  number,
  { rejectValue: string }
>("catalogo/cargarProductos", async (cooperativaId, { rejectWithValue }) => {
  try {
    const datos = await listarProductosApi(cooperativaId);
    if (!Array.isArray(datos) || !datos.every(esProducto)) {
      return rejectWithValue(
        "La respuesta del servidor no tiene un formato de productos válido",
      );
    }
    return datos;
  } catch (error: unknown) {
    if (error instanceof ErrorApi) {
      return rejectWithValue(error.message);
    }
    return rejectWithValue("No se pudieron cargar los productos del catálogo");
  }
});

/**
 * Slice de Redux Toolkit que gestiona los productos y el estado de carga del catálogo.
 */
export const catalogoSlice = createSlice({
  name: "catalogo",
  initialState: estadoInicial,
  reducers: {},
  extraReducers: (constructor) => {
    constructor
      .addCase(cargarProductos.pending, (estado) => {
        estado.estado = "cargando";
        estado.error = null;
      })
      .addCase(cargarProductos.fulfilled, (estado, accion) => {
        estado.estado = "listo";
        estado.productos = accion.payload;
        estado.error = null;
      })
      .addCase(cargarProductos.rejected, (estado, accion) => {
        estado.estado = "error";
        estado.error =
          accion.payload ??
          accion.error.message ??
          "No se pudieron cargar los productos del catálogo";
      });
  },
});

export default catalogoSlice.reducer;
