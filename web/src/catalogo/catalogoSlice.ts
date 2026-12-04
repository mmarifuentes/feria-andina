import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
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

interface RespuestaErrorApi {
  readonly error?: unknown;
}

const estadoInicial: EstadoSliceCatalogo = {
  productos: [],
  estado: "inicial",
  error: null,
};

/**
 * Extrae el mensaje de error en español si la API devolvió `{ error: string }`.
 */
function extraerMensajeError(cuerpo: unknown): string {
  if (typeof cuerpo === "object" && cuerpo !== null && "error" in cuerpo) {
    const posibleError = (cuerpo as RespuestaErrorApi).error;
    if (typeof posibleError === "string" && posibleError.trim().length > 0) {
      return posibleError;
    }
  }

  return "No se pudieron cargar los productos del catálogo";
}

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
 * Thunk asíncrono que consulta el listado de productos de una cooperativa
 * llamando a `GET /api/productos?cooperativaId=${cooperativaId}`.
 */
export const cargarProductos = createAsyncThunk<
  Producto[],
  number,
  { rejectValue: string }
>("catalogo/cargarProductos", async (cooperativaId, { rejectWithValue }) => {
  try {
    const respuesta = await fetch(
      `/api/productos?cooperativaId=${cooperativaId}`,
    );

    if (!respuesta.ok) {
      let cuerpoError: unknown = null;
      try {
        cuerpoError = await respuesta.json();
      } catch {
        cuerpoError = null;
      }

      return rejectWithValue(extraerMensajeError(cuerpoError));
    }

    const datos: unknown = await respuesta.json();
    if (!Array.isArray(datos) || !datos.every(esProducto)) {
      return rejectWithValue(
        "La respuesta del servidor no tiene un formato de productos válido",
      );
    }

    return datos;
  } catch {
    return rejectWithValue("No se pudo conectar con el servidor");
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
