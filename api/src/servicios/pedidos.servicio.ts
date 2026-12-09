import { ErrorAplicacion } from "../errores/errorAplicacion.js";
import type { RepositorioPedidos } from "../repositorios/pedidos.repositorio.js";
import {
  TRANSICIONES_ESTADO_PEDIDO,
  type CambiarEstadoPedidoEntrada,
  type CrearPedidoEntrada,
  type EstadoPedido,
  type ItemPedido,
  type ItemPedidoEntrada,
  type Pedido,
  type Producto,
} from "../tipos/pedidos.tipos.js";

/**
 * Redondea un importe en pesos a 2 decimales evitando imprecisiones de coma flotante.
 */
function redondearImporte(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Valida las reglas de negocio de un ítem contra el producto activo obtenido del repositorio:
 * existencia, pertenencia a la cooperativa del pedido y stock disponible suficiente.
 */
function validarProductoParaPedido(
  itemEntrada: ItemPedidoEntrada,
  producto: Producto | null,
  cooperativaId: number,
): asserts producto is Producto {
  if (!producto) {
    throw new ErrorAplicacion(404, "Producto no encontrado");
  }

  if (producto.cooperativaId !== cooperativaId) {
    throw new ErrorAplicacion(
      400,
      "Todos los productos deben pertenecer a la cooperativa del pedido",
    );
  }

  if (itemEntrada.cantidad > producto.stock) {
    throw new ErrorAplicacion(
      409,
      "Stock insuficiente para el producto solicitado",
    );
  }
}

/**
 * Construye una línea de pedido congelando el precio unitario vigente del producto.
 */
function construirItemPedido(
  itemEntrada: ItemPedidoEntrada,
  producto: Producto,
): ItemPedido {
  return {
    productoId: producto.id,
    cantidad: itemEntrada.cantidad,
    precioUnitario: producto.precio,
    subtotal: redondearImporte(itemEntrada.cantidad * producto.precio),
  };
}

/**
 * Calcula el importe total del pedido a partir de los subtotales de sus ítems.
 */
function calcularTotalPedido(items: readonly ItemPedido[]): number {
  const totalSinRedondear = items.reduce(
    (acumulado, item) => acumulado + item.subtotal,
    0,
  );
  return redondearImporte(totalSinRedondear);
}

/**
 * Crea un nuevo pedido en estado inicial `"recibido"` validando existencia de cooperativa
 * y productos activos, pertenencia a la misma cooperativa y stock disponible antes de
 * descontar inventario de forma atómica (RF3).
 *
 * @throws {ErrorAplicacion} `404` si no existe cooperativa/producto, `400` si un producto
 *         pertenece a otra cooperativa, o `409` si el stock disponible es insuficiente.
 */
export async function crearPedido(
  repositorio: RepositorioPedidos,
  entrada: CrearPedidoEntrada,
): Promise<Pedido> {
  const cooperativa = await repositorio.buscarCooperativaPorId(
    entrada.cooperativaId,
  );
  if (!cooperativa) {
    throw new ErrorAplicacion(404, "Cooperativa no encontrada");
  }

  const itemsCalculados: ItemPedido[] = [];

  for (const itemEntrada of entrada.items) {
    const producto = await repositorio.buscarProductoActivoPorId(
      itemEntrada.productoId,
    );
    validarProductoParaPedido(itemEntrada, producto, entrada.cooperativaId);
    itemsCalculados.push(construirItemPedido(itemEntrada, producto));
  }

  return repositorio.guardarPedidoYDescontarStock({
    cooperativaId: entrada.cooperativaId,
    items: itemsCalculados,
    total: calcularTotalPedido(itemsCalculados),
  });
}

/**
 * Lista los pedidos pertenecientes exclusivamente a la cooperativa autenticada (RF4).
 */
export async function listarPedidosDeCooperativa(
  repositorio: RepositorioPedidos,
  cooperativaId: number,
  estado?: EstadoPedido,
): Promise<readonly Pedido[]> {
  return repositorio.listarPedidosPorCooperativa(cooperativaId, estado);
}

/**
 * Cambia el estado de un pedido perteneciente a la cooperativa autenticada validando
 * la transición estricta `recibido -> preparado -> entregado` (RF4).
 *
 * @throws {ErrorAplicacion} `404` si el pedido no existe o pertenece a otra cooperativa;
 *         `409` si la transición de estado está fuera de secuencia.
 */
export async function cambiarEstadoPedido(
  repositorio: RepositorioPedidos,
  pedidoId: string,
  cooperativaId: number,
  entrada: CambiarEstadoPedidoEntrada,
): Promise<Pedido> {
  const pedido = await repositorio.buscarPedidoPorId(pedidoId);
  if (!pedido || pedido.cooperativaId !== cooperativaId) {
    throw new ErrorAplicacion(404, "Pedido no encontrado");
  }

  const estadosPermitidos = TRANSICIONES_ESTADO_PEDIDO[pedido.estado];
  if (!estadosPermitidos.includes(entrada.estado)) {
    throw new ErrorAplicacion(409, "Transición de estado no permitida");
  }

  const actualizado = await repositorio.actualizarEstadoPedido(
    pedidoId,
    cooperativaId,
    entrada.estado,
  );
  if (!actualizado) {
    throw new ErrorAplicacion(404, "Pedido no encontrado");
  }

  return actualizado;
}
