import { ErrorAplicacion } from "../errores/errorAplicacion.js";
import type { LoginEntrada } from "../tipos/dominio.tipos.js";

function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Valida la estructura y obligatoriedad de `email` y `clave` para `POST /api/auth/login`.
 *
 * @throws {ErrorAplicacion} `400` si el cuerpo no es un objeto plano o falta algún campo.
 */
export function validarLoginEntrada(cuerpo: unknown): LoginEntrada {
  if (!esObjetoPlano(cuerpo)) {
    throw new ErrorAplicacion(400, "Cuerpo de la petición inválido");
  }

  const { email, clave } = cuerpo;

  if (
    typeof email !== "string" ||
    email.trim().length === 0 ||
    typeof clave !== "string" ||
    clave.trim().length === 0
  ) {
    throw new ErrorAplicacion(400, "El email y la clave son obligatorios");
  }

  return {
    email: email.trim().toLowerCase(),
    clave,
  };
}
