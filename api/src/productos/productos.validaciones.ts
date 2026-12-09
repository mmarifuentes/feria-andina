import { ErrorAplicacion } from "../errores/errorAplicacion.js";
import { parsearEnteroPositivoCadena } from "../middlewares/autenticacion.js";
import type {
  ActualizarProductoEntrada,
  CrearProductoEntrada,
} from "../tipos/dominio.tipos.js";

function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Valida y parsea el parámetro de ruta `:id` de productos como entero positivo (`>= 1`).
 *
 * @throws {ErrorAplicacion} `400` si el identificador no es un entero positivo.
 */
export function validarIdProductoParametro(valor: unknown): number {
  const id = parsearEnteroPositivoCadena(valor);
  if (id === null) {
    throw new ErrorAplicacion(
      400,
      "El identificador del producto debe ser un entero positivo",
    );
  }
  return id;
}

/**
 * Valida los datos del cuerpo para `POST /api/productos` y `PUT /api/productos/:id`.
 *
 * @throws {ErrorAplicacion} `400` si falta algún campo o los valores incumplen las reglas de dominio.
 */
export function validarDatosProducto(
  cuerpo: unknown,
): CrearProductoEntrada & ActualizarProductoEntrada {
  if (!esObjetoPlano(cuerpo)) {
    throw new ErrorAplicacion(400, "Cuerpo de la petición inválido");
  }

  const { nombre, precio, stock, categoria } = cuerpo;

  if (typeof nombre !== "string" || nombre.trim().length === 0) {
    throw new ErrorAplicacion(400, "El nombre del producto es obligatorio");
  }

  if (typeof precio !== "number" || !Number.isFinite(precio) || precio <= 0) {
    throw new ErrorAplicacion(400, "El precio debe ser un número mayor a 0");
  }

  if (
    typeof stock !== "number" ||
    !Number.isSafeInteger(stock) ||
    stock < 0
  ) {
    throw new ErrorAplicacion(
      400,
      "El stock debe ser un entero mayor o igual a 0",
    );
  }

  if (typeof categoria !== "string" || categoria.trim().length === 0) {
    throw new ErrorAplicacion(400, "La categoría del producto es obligatoria");
  }

  return {
    nombre: nombre.trim(),
    precio,
    stock,
    categoria: categoria.trim(),
  };
}
