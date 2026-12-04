/**
 * Estados posibles en el ciclo de vida de un pedido.
 * Todo pedido nuevo se crea siempre en estado "pendiente".
 */
export type EstadoPedido =
  | "pendiente"
  | "preparado"
  | "entregado"
  | "cancelado";

/**
 * Transiciones válidas de estado para mantener la consistencia del flujo.
 * "entregado" y "cancelado" son estados finales.
 */
export const TRANSICIONES_ESTADO_PEDIDO: Readonly<
  Record<EstadoPedido, readonly EstadoPedido[]>
> = {
  pendiente: ["preparado", "cancelado"],
  preparado: ["entregado", "cancelado"],
  entregado: [],
  cancelado: [],
};

/**
 * Cooperativa productora registrada en Feria Andina.
 */
export interface Cooperativa {
  readonly id: string;
  nombre: string;
  readonly creadaEn: string;
}

/**
 * Producto ofrecido por una cooperativa específica.
 */
export interface Producto {
  readonly id: string;
  readonly cooperativaId: string;
  nombre: string;
  /** Precio unitario expresado en pesos (>= 0). */
  precioUnitario: number;
  /** Cantidad disponible en inventario (entero >= 0). */
  stockDisponible: number;
}

/**
 * Línea individual dentro de un pedido.
 * Congela el precio unitario del producto al momento de crear el pedido.
 */
export interface ItemPedido {
  readonly productoId: string;
  /** Cantidad solicitada (entero >= 1). */
  cantidad: number;
  /** Precio unitario en pesos vigente al crear el pedido (>= 0). */
  precioUnitario: number;
  /** Resultado de cantidad * precioUnitario (en pesos). */
  subtotal: number;
}

/**
 * Pedido realizado a una única cooperativa.
 */
export interface Pedido {
  readonly id: string;
  readonly cooperativaId: string;
  estado: EstadoPedido;
  /** Debe contener al menos un ítem y todos deben pertenecer a cooperativaId. */
  items: readonly ItemPedido[];
  /** Suma de los subtotales de todos los ítems, en pesos. */
  total: number;
  readonly creadoEn: string;
  actualizadoEn: string;
}

/**
 * Ítem validado de entrada para la creación de un pedido.
 */
export interface ItemPedidoEntrada {
  readonly productoId: string;
  readonly cantidad: number;
}

/**
 * Datos validados de entrada para `POST /api/pedidos`.
 */
export interface CrearPedidoEntrada {
  readonly cooperativaId: string;
  readonly items: readonly ItemPedidoEntrada[];
}
