import type {
  Cooperativa,
  ItemPedido,
  Pedido,
  Producto,
} from "../tipos/pedidos.tipos.js";

/**
 * Datos ya validados para persistir un pedido y descontar el stock asociado.
 */
export interface DatosNuevoPedido {
  readonly cooperativaId: string;
  readonly items: readonly ItemPedido[];
  readonly total: number;
}

/**
 * Datos semilla opcionales para inicializar el repositorio en memoria.
 */
export interface DatosInicialesRepositorioPedidos {
  readonly cooperativas?: readonly Cooperativa[];
  readonly productos?: readonly Producto[];
  readonly pedidos?: readonly Pedido[];
}

/**
 * Contrato de persistencia para cooperativas, productos y pedidos.
 */
export interface RepositorioPedidos {
  buscarCooperativaPorId(id: string): Promise<Cooperativa | null>;
  buscarProductoPorId(id: string): Promise<Producto | null>;
  guardarPedidoYDescontarStock(datos: DatosNuevoPedido): Promise<Pedido>;
  buscarPedidoPorId(id: string): Promise<Pedido | null>;
}

/**
 * Prefijo y cantidad mínima de dígitos usados al generar IDs secuenciales de pedido.
 */
const PREFIJO_ID_PEDIDO = "ped-";
const DIGITOS_ID_PEDIDO = 3;

/**
 * Crea una copia defensiva de los ítems de un pedido.
 */
function clonarItems(items: readonly ItemPedido[]): ItemPedido[] {
  return items.map((item) => ({ ...item }));
}

/**
 * Crea una copia defensiva de un pedido junto con sus ítems.
 */
function clonarPedido(pedido: Pedido): Pedido {
  return {
    ...pedido,
    items: clonarItems(pedido.items),
  };
}

/**
 * Genera un identificador secuencial de pedido con formato `ped-001`.
 */
function generarIdPedido(secuencia: number): string {
  return `${PREFIJO_ID_PEDIDO}${String(secuencia).padStart(DIGITOS_ID_PEDIDO, "0")}`;
}

/**
 * Crea un repositorio en memoria para el MVP y pruebas de integración reales
 * sin mockear validaciones ni lógica de stock.
 */
export function crearRepositorioPedidosEnMemoria(
  datosIniciales: DatosInicialesRepositorioPedidos = {},
): RepositorioPedidos {
  const cooperativas = new Map<string, Cooperativa>();
  const productos = new Map<string, Producto>();
  const pedidos = new Map<string, Pedido>();

  for (const cooperativa of datosIniciales.cooperativas ?? []) {
    cooperativas.set(cooperativa.id, { ...cooperativa });
  }

  for (const producto of datosIniciales.productos ?? []) {
    productos.set(producto.id, { ...producto });
  }

  for (const pedido of datosIniciales.pedidos ?? []) {
    pedidos.set(pedido.id, clonarPedido(pedido));
  }

  let secuenciaPedido = pedidos.size;

  return {
    async buscarCooperativaPorId(id: string): Promise<Cooperativa | null> {
      const cooperativa = cooperativas.get(id);
      return cooperativa ? { ...cooperativa } : null;
    },

    async buscarProductoPorId(id: string): Promise<Producto | null> {
      const producto = productos.get(id);
      return producto ? { ...producto } : null;
    },

    async guardarPedidoYDescontarStock(
      datos: DatosNuevoPedido,
    ): Promise<Pedido> {
      for (const item of datos.items) {
        const producto = productos.get(item.productoId);
        if (producto) {
          producto.stockDisponible -= item.cantidad;
        }
      }

      secuenciaPedido += 1;
      const ahora = new Date().toISOString();
      const nuevoPedido: Pedido = {
        id: generarIdPedido(secuenciaPedido),
        cooperativaId: datos.cooperativaId,
        estado: "pendiente",
        items: clonarItems(datos.items),
        total: datos.total,
        creadoEn: ahora,
        actualizadoEn: ahora,
      };

      pedidos.set(nuevoPedido.id, clonarPedido(nuevoPedido));

      return nuevoPedido;
    },

    async buscarPedidoPorId(id: string): Promise<Pedido | null> {
      const pedido = pedidos.get(id);
      return pedido ? clonarPedido(pedido) : null;
    },
  };
}
