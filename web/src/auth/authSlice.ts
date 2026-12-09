import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { ErrorApi, iniciarSesionApi } from "../api/cliente.js";
import type { UsuarioAutenticado } from "../types.js";

/**
 * Estados posibles del flujo de autenticación en Redux.
 */
export type EstadoAuth = "inactivo" | "cargando" | "error";

/**
 * Estado global de sesión administrado por `authSlice` (RF1).
 */
export interface EstadoSliceAuth {
  usuario: UsuarioAutenticado | null;
  estado: EstadoAuth;
  error: string | null;
}

/**
 * Credenciales enviadas al thunk `iniciarSesion`.
 */
export interface CredencialesAcceso {
  readonly email: string;
  readonly clave: string;
}

const estadoInicial: EstadoSliceAuth = {
  usuario: null,
  estado: "inactivo",
  error: null,
};

/**
 * Thunk asíncrono que autentica contra `POST /api/auth/login` y guarda el perfil
 * con su rol (`cooperativa` o `comprador`) en Redux.
 */
export const iniciarSesion = createAsyncThunk<
  UsuarioAutenticado,
  CredencialesAcceso,
  { rejectValue: string }
>("auth/iniciarSesion", async ({ email, clave }, { rejectWithValue }) => {
  try {
    return await iniciarSesionApi(email, clave);
  } catch (error: unknown) {
    if (error instanceof ErrorApi) {
      return rejectWithValue(error.message);
    }
    return rejectWithValue("No se pudo iniciar sesión");
  }
});

/**
 * Slice de Redux Toolkit para autenticación por rol en Feria Andina (RF1).
 */
export const authSlice = createSlice({
  name: "auth",
  initialState: estadoInicial,
  reducers: {
    cerrarSesion(estado) {
      estado.usuario = null;
      estado.estado = "inactivo";
      estado.error = null;
    },
    establecerUsuario(
      estado,
      accion: PayloadAction<UsuarioAutenticado | null>,
    ) {
      estado.usuario = accion.payload;
      estado.estado = "inactivo";
      estado.error = null;
    },
    limpiarErrorAuth(estado) {
      estado.error = null;
      if (estado.estado === "error") {
        estado.estado = "inactivo";
      }
    },
  },
  extraReducers: (constructor) => {
    constructor
      .addCase(iniciarSesion.pending, (estado) => {
        estado.estado = "cargando";
        estado.error = null;
      })
      .addCase(iniciarSesion.fulfilled, (estado, accion) => {
        estado.usuario = accion.payload;
        estado.estado = "inactivo";
        estado.error = null;
      })
      .addCase(iniciarSesion.rejected, (estado, accion) => {
        estado.usuario = null;
        estado.estado = "error";
        estado.error =
          accion.payload ?? accion.error.message ?? "No se pudo iniciar sesión";
      });
  },
});

export const { cerrarSesion, establecerUsuario, limpiarErrorAuth } =
  authSlice.actions;

export default authSlice.reducer;
