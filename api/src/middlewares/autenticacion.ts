import type { Request } from "express";
import { ErrorAplicacion } from "../errores/errorAplicacion.js";
import type { RolUsuario } from "../tipos/dominio.tipos.js";

/**
 * Contexto autenticado para peticiones ejecutadas con rol `cooperativa`.
 */
export interface SesionCooperativa {
  readonly rol: "cooperativa";
  readonly cooperativaId: number;
}

/**
 * Contexto autenticado para peticiones ejecutadas con rol `comprador`.
 */
export interface SesionComprador {
  readonly rol: "comprador";
}

/**
 * Parsea una cadena como número entero positivo (`>= 1`).
 * Rechaza arreglos, vacíos, signos, decimales, cero y números fuera de rango seguro.
 */
export function parsearEnteroPositivoCadena(valor: unknown): number | null {
  if (typeof valor !== "string") {
    return null;
  }

  const normalizado = valor.trim();
  if (!/^\d+$/.test(normalizado)) {
    return null;
  }

  const numero = Number(normalizado);
  if (!Number.isSafeInteger(numero) || numero < 1) {
    return null;
  }

  return numero;
}

/**
 * Extrae y valida la cabecera `x-usuario-rol`.
 *
 * @throws {ErrorAplicacion} `401` si la cabecera falta, está vacía o no corresponde a un rol válido.
 */
export function extraerRolAutenticado(req: Request): RolUsuario {
  const cabeceraRol = req.headers["x-usuario-rol"];
  if (typeof cabeceraRol !== "string") {
    throw new ErrorAplicacion(401, "Autenticación requerida");
  }

  const rolNormalizado = cabeceraRol.trim();
  if (rolNormalizado === "cooperativa" || rolNormalizado === "comprador") {
    return rolNormalizado;
  }

  throw new ErrorAplicacion(401, "Autenticación requerida");
}

/**
 * Exige que la petición esté autenticada con rol `comprador`.
 *
 * Orden de validación:
 * 1. Sin cabecera `x-usuario-rol` válida -> `401`.
 * 2. Con rol distinto a `comprador` -> `403`.
 */
export function requerirComprador(
  req: Request,
  mensajeProhibido: string = "Permisos insuficientes para este recurso",
): SesionComprador {
  const rol = extraerRolAutenticado(req);
  if (rol !== "comprador") {
    throw new ErrorAplicacion(403, mensajeProhibido);
  }

  return { rol: "comprador" };
}

/**
 * Exige que la petición esté autenticada con rol `cooperativa` y cabecera `x-cooperativa-id` válida.
 *
 * Orden de validación:
 * 1. Sin cabecera `x-usuario-rol` válida -> `401`.
 * 2. Con rol distinto a `cooperativa` (por ejemplo `comprador`) -> `403`.
 * 3. Sin `x-cooperativa-id` entero positivo (`>= 1`) -> `401`.
 */
export function requerirCooperativa(
  req: Request,
  mensajeProhibido: string = "Permisos insuficientes para este recurso",
): SesionCooperativa {
  const rol = extraerRolAutenticado(req);
  if (rol !== "cooperativa") {
    throw new ErrorAplicacion(403, mensajeProhibido);
  }

  const cooperativaId = parsearEnteroPositivoCadena(
    req.headers["x-cooperativa-id"],
  );
  if (cooperativaId === null) {
    throw new ErrorAplicacion(401, "Autenticación requerida");
  }

  return {
    rol: "cooperativa",
    cooperativaId,
  };
}
