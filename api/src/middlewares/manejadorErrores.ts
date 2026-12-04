import type {
  ErrorRequestHandler,
  NextFunction,
  Request,
  Response,
} from "express";
import { ErrorAplicacion } from "../errores/errorAplicacion.js";

/**
 * Verifica si un error corresponde a un JSON mal formado capturado por `express.json()`.
 */
function esErrorJsonMalFormado(error: unknown): boolean {
  if (!(error instanceof SyntaxError)) {
    return false;
  }

  const errorConEstado = error as SyntaxError & {
    status?: unknown;
    body?: unknown;
  };
  return errorConEstado.status === 400 && "body" in errorConEstado;
}

/**
 * Middleware centralizado de manejo de errores de Express.
 *
 * Devuelve siempre el formato unificado `{ "error": string }`:
 * - `ErrorAplicacion`: usa su código HTTP (`400`, `404`, `409`) y su mensaje en español.
 * - JSON mal formado: responde `400 Bad Request`.
 * - Cualquier otro error: responde `500 Internal Server Error` con mensaje genérico.
 */
export const manejadorErrores: ErrorRequestHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (error instanceof ErrorAplicacion) {
    res.status(error.codigoEstado).json({ error: error.message });
    return;
  }

  if (esErrorJsonMalFormado(error)) {
    res.status(400).json({ error: "Cuerpo de la petición inválido" });
    return;
  }

  res.status(500).json({ error: "Error interno del servidor" });
};
