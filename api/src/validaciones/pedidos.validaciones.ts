import type { Request } from "express";
import { ErrorAplicacion } from "../errores/errorAplicacion.js";
import {
  ESTADOS_PEDIDO_VALIDOS,
  type CambiarEstadoPedidoEntrada,
  type CrearPedidoEntrada,
  type EstadoPedido,
  type ItemPedidoEntrada,
} from "../tipos/pedidos.tipos.js";

function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isSafeInteger(valor) && valor >= 1;
}

function esEstadoPedidoValido(valor: unknown): valor is EstadoPedido {
  return (
    typeof valor === "string" &&
    ESTADOS_PEDIDO_VALIDOS.some((estado) => estado === valor)
  );
}

/**
 * Valida la forma, tipos y restricciones estructurales del payload de `POST /api/pedidos` (RF3).
 *
 * @throws {ErrorAplicacion} `400` si el payload incumple el contrato.
 */
export function validarCrearPedido(cuerpo: unknown): CrearPedidoEntrada {
  if (!esObjetoPlano(cuerpo)) {
    throw new ErrorAplicacion(400, "Cuerpo de la petición inválido");
  }

  const { cooperativaId, items } = cuerpo;

  if (!esEnteroPositivo(cooperativaId)) {
    throw new ErrorAplicacion(400, "La cooperativa debe ser un entero positivo");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ErrorAplicacion(400, "El pedido debe incluir al menos un ítem");
  }

  const itemsValidados: ItemPedidoEntrada[] = [];
  const productosVistos = new Set<number>();

  for (const item of items) {
    if (!esObjetoPlano(item)) {
      throw new ErrorAplicacion(
        400,
        "Cada ítem debe incluir un productoId entero positivo",
      );
    }

    const { productoId, cantidad } = item;

    if (!esEnteroPositivo(productoId)) {
      throw new ErrorAplicacion(
        400,
        "Cada ítem debe incluir un productoId entero positivo",
      );
    }

    if (!esEnteroPositivo(cantidad)) {
      throw new ErrorAplicacion(
        400,
        "La cantidad de cada ítem debe ser un entero mayor o igual a 1",
      );
    }

    if (productosVistos.has(productoId)) {
      throw new ErrorAplicacion(
        400,
        "No se permiten productos duplicados en el mismo pedido",
      );
    }

    productosVistos.add(productoId);
    itemsValidados.push({
      productoId,
      cantidad,
    });
  }

  return {
    cooperativaId,
    items: itemsValidados,
  };
}

/**
 * Valida el parámetro de consulta opcional `estado` para `GET /api/pedidos` (RF4).
 *
 * @throws {ErrorAplicacion} `400` si `estado` fue enviado pero no es válido.
 */
export function validarFiltroEstadoPedido(
  consulta: Request["query"],
): EstadoPedido | undefined {
  if (consulta.estado === undefined) {
    return undefined;
  }

  if (!esEstadoPedidoValido(consulta.estado)) {
    throw new ErrorAplicacion(400, "Estado de pedido inválido");
  }

  return consulta.estado;
}

/**
 * Valida el parámetro de ruta `:id` de `PATCH /api/pedidos/:id/estado`.
 *
 * @throws {ErrorAplicacion} `400` si `id` falta o está compuesto solo por espacios.
 */
export function validarIdPedidoParametro(valor: unknown): string {
  if (typeof valor !== "string" || valor.trim().length === 0) {
    throw new ErrorAplicacion(400, "El identificador del pedido es obligatorio");
  }

  return valor.trim();
}

/**
 * Valida el cuerpo de `PATCH /api/pedidos/:id/estado` (RF4).
 *
 * @throws {ErrorAplicacion} `400` si el cuerpo no es un objeto plano o `estado` no pertenece a `EstadoPedido`.
 */
export function validarCambiarEstadoPedido(
  cuerpo: unknown,
): CambiarEstadoPedidoEntrada {
  if (!esObjetoPlano(cuerpo)) {
    throw new ErrorAplicacion(400, "Cuerpo de la petición inválido");
  }

  const { estado } = cuerpo;
  if (!esEstadoPedidoValido(estado)) {
    throw new ErrorAplicacion(400, "Estado de pedido inválido");
  }

  return { estado };
}
