import { ErrorAplicacion } from "../errores/errorAplicacion.js";
import type {
  CrearPedidoEntrada,
  ItemPedidoEntrada,
} from "../tipos/pedidos.tipos.js";

/**
 * Verifica que un valor desconocido sea un objeto plano (ni nulo ni arreglo).
 */
function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Valida la forma, tipos y restricciones estructurales del payload de `POST /api/pedidos`.
 *
 * @param cuerpo Cuerpo sin validar recibido en `req.body`.
 * @returns Entrada tipada y normalizada lista para el servicio de pedidos.
 * @throws {ErrorAplicacion} Con código HTTP `400` si el payload incumple el contrato.
 */
export function validarCrearPedido(cuerpo: unknown): CrearPedidoEntrada {
  if (!esObjetoPlano(cuerpo)) {
    throw new ErrorAplicacion(400, "Cuerpo de la petición inválido");
  }

  const { cooperativaId, items } = cuerpo;

  if (typeof cooperativaId !== "string" || cooperativaId.trim().length === 0) {
    throw new ErrorAplicacion(400, "La cooperativa es obligatoria");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ErrorAplicacion(400, "El pedido debe incluir al menos un ítem");
  }

  const itemsValidados: ItemPedidoEntrada[] = [];
  const productosVistos = new Set<string>();

  for (const item of items) {
    if (!esObjetoPlano(item)) {
      throw new ErrorAplicacion(
        400,
        "Cada ítem debe incluir un productoId válido",
      );
    }

    const { productoId, cantidad } = item;

    if (typeof productoId !== "string" || productoId.trim().length === 0) {
      throw new ErrorAplicacion(
        400,
        "Cada ítem debe incluir un productoId válido",
      );
    }

    if (
      typeof cantidad !== "number" ||
      !Number.isInteger(cantidad) ||
      cantidad < 1
    ) {
      throw new ErrorAplicacion(
        400,
        "La cantidad de cada ítem debe ser un entero mayor o igual a 1",
      );
    }

    const productoIdNormalizado = productoId.trim();
    if (productosVistos.has(productoIdNormalizado)) {
      throw new ErrorAplicacion(
        400,
        "No se permiten productos duplicados en el mismo pedido",
      );
    }

    productosVistos.add(productoIdNormalizado);
    itemsValidados.push({
      productoId: productoIdNormalizado,
      cantidad,
    });
  }

  return {
    cooperativaId: cooperativaId.trim(),
    items: itemsValidados,
  };
}
