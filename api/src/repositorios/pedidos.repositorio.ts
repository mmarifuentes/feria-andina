import type {
  DatosInicialesRepositorioFeria,
  DatosNuevoPedido,
  RepositorioFeria,
} from "./feria.repositorio.js";
import { crearRepositorioFeriaEnMemoria } from "./feria.repositorio.js";

export type { DatosNuevoPedido };

/**
 * Datos semilla opcionales para inicializar el repositorio de pedidos en memoria.
 */
export type DatosInicialesRepositorioPedidos = DatosInicialesRepositorioFeria;

/**
 * Subconjunto del repositorio compartido requerido por el módulo de pedidos (RF3 y RF4).
 */
export type RepositorioPedidos = Pick<
  RepositorioFeria,
  | "buscarCooperativaPorId"
  | "buscarProductoActivoPorId"
  | "buscarProductoPorId"
  | "guardarPedidoYDescontarStock"
  | "buscarPedidoPorId"
  | "listarPedidosPorCooperativa"
  | "actualizarEstadoPedido"
>;

/**
 * Crea un repositorio de pedidos en memoria delegando en el repositorio compartido de Feria Andina.
 */
export function crearRepositorioPedidosEnMemoria(
  datosIniciales?: DatosInicialesRepositorioPedidos,
): RepositorioFeria {
  return crearRepositorioFeriaEnMemoria(datosIniciales);
}
