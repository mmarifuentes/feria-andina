import type {
  Cooperativa,
  Producto,
  ProductoRegistro,
} from "./dominio.tipos.js";

export type { Cooperativa, Producto, ProductoRegistro };

/**
 * Estados unificados en el ciclo de vida de un pedido (RF3 y RF4).
 * Todo pedido nuevo se crea siempre en estado `"recibido"`.
 */
export type EstadoPedido = "recibido" | "preparado" | "entregado";

/**
 * Lista de estados válidos para validaciones en tiempo de ejecución.
 */
export const ESTADOS_PEDIDO_VALIDOS: readonly EstadoPedido[] = [
  "recibido",
  "preparado",
  "entregado",
];

/**
 * Transiciones válidas de estado para mantener la consistencia estricta del flujo RF4:
 * `recibido -> preparado -> entregado` (`"entregado"` es estado final).
 */
export const TRANSICIONES_ESTADO_PEDIDO: Readonly<
  Record<EstadoPedido, readonly EstadoPedido[]>
> = {
  recibido: ["preparado"],
  preparado: ["entregado"],
  entregado: [],
};

/**
 * Línea individual dentro de un pedido.
 * Congela el precio unitario del producto al momento de confirmar el pedido.
 */
export interface ItemPedido {
  readonly productoId: number;
  /** Cantidad solicitada (entero >= 1). */
  readonly cantidad: number;
  /** Precio unitario en pesos vigente al crear el pedido (>= 0). */
  readonly precioUnitario: number;
  /** Resultado de `cantidad * precioUnitario` redondeado a 2 decimales. */
  readonly subtotal: number;
}

/**
 * Pedido realizado por un comprador a una única cooperativa (RF3 y RF4).
 */
export interface Pedido {
  readonly id: string;
  readonly cooperativaId: number;
  estado: EstadoPedido;
  /** Debe contener al menos un ítem y todos deben pertenecer a `cooperativaId`. */
  readonly items: readonly ItemPedido[];
  /** Suma de los subtotales de todos los ítems, en pesos. */
  readonly total: number;
  readonly creadoEn: string;
  actualizadoEn: string;
}

/**
 * Ítem validado de entrada para la creación de un pedido.
 */
export interface ItemPedidoEntrada {
  readonly productoId: number;
  readonly cantidad: number;
}

/**
 * Datos validados de entrada para `POST /api/pedidos`.
 */
export interface CrearPedidoEntrada {
  readonly cooperativaId: number;
  readonly items: readonly ItemPedidoEntrada[];
}

/**
 * Datos validados de entrada para `PATCH /api/pedidos/:id/estado`.
 */
export interface CambiarEstadoPedidoEntrada {
  readonly estado: EstadoPedido;
}
