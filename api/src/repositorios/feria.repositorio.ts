import type {
  ActualizarProductoEntrada,
  Cooperativa,
  CrearProductoEntrada,
  Producto,
  ProductoRegistro,
  Usuario,
} from "../tipos/dominio.tipos.js";
import type {
  EstadoPedido,
  ItemPedido,
  Pedido,
} from "../tipos/pedidos.tipos.js";
import { crearDatosSemillaFeria } from "./datosSemilla.js";

/**
 * Datos ya validados para persistir un pedido y descontar el stock asociado.
 */
export interface DatosNuevoPedido {
  readonly cooperativaId: number;
  readonly items: readonly ItemPedido[];
  readonly total: number;
}

/**
 * Datos semilla opcionales para inicializar el repositorio en memoria.
 * Si se omite al construir el repositorio, se precargan los datos de demostración de Feria Andina.
 */
export interface DatosInicialesRepositorioFeria {
  readonly usuarios?: readonly Usuario[];
  readonly cooperativas?: readonly Cooperativa[];
  readonly productos?: readonly (Producto | ProductoRegistro)[];
  readonly pedidos?: readonly Pedido[];
}

/**
 * Contrato de persistencia compartido para usuarios, cooperativas, productos y pedidos (RF1 a RF5).
 */
export interface RepositorioFeria {
  buscarUsuarioPorEmail(email: string): Promise<Usuario | null>;
  buscarCooperativaPorId(id: number): Promise<Cooperativa | null>;
  listarProductosActivos(
    cooperativaId: number,
    pagina: number,
    limite: number,
  ): Promise<readonly Producto[]>;
  buscarProductoPorId(id: number): Promise<ProductoRegistro | null>;
  buscarProductoActivoPorId(id: number): Promise<Producto | null>;
  crearProducto(
    cooperativaId: number,
    entrada: CrearProductoEntrada,
  ): Promise<Producto>;
  actualizarProducto(
    id: number,
    cooperativaId: number,
    entrada: ActualizarProductoEntrada,
  ): Promise<Producto | null>;
  eliminarProducto(id: number, cooperativaId: number): Promise<boolean>;
  guardarPedidoYDescontarStock(datos: DatosNuevoPedido): Promise<Pedido>;
  buscarPedidoPorId(id: string): Promise<Pedido | null>;
  listarPedidosPorCooperativa(
    cooperativaId: number,
    estado?: EstadoPedido,
  ): Promise<readonly Pedido[]>;
  actualizarEstadoPedido(
    id: string,
    cooperativaId: number,
    nuevoEstado: EstadoPedido,
  ): Promise<Pedido | null>;
}

const PREFIJO_ID_PEDIDO = "ped-";
const DIGITOS_ID_PEDIDO = 3;

function clonarItems(items: readonly ItemPedido[]): ItemPedido[] {
  return items.map((item) => ({ ...item }));
}

function clonarPedido(pedido: Pedido): Pedido {
  return {
    ...pedido,
    items: clonarItems(pedido.items),
  };
}

function aProductoPublico(registro: ProductoRegistro): Producto {
  return {
    id: registro.id,
    cooperativaId: registro.cooperativaId,
    nombre: registro.nombre,
    precio: registro.precio,
    stock: registro.stock,
    categoria: registro.categoria,
  };
}

function normalizarRegistroProducto(
  producto: Producto | ProductoRegistro,
): ProductoRegistro {
  const activo = "activo" in producto ? producto.activo : true;
  return {
    id: producto.id,
    cooperativaId: producto.cooperativaId,
    nombre: producto.nombre,
    precio: producto.precio,
    stock: producto.stock,
    categoria: producto.categoria,
    activo,
  };
}

function generarIdPedido(secuencia: number): string {
  return `${PREFIJO_ID_PEDIDO}${String(secuencia).padStart(DIGITOS_ID_PEDIDO, "0")}`;
}

function extraerSecuenciaPedido(id: string): number {
  const coincidencia = /^ped-(\d+)$/.exec(id);
  if (!coincidencia || !coincidencia[1]) {
    return 0;
  }
  const numero = Number(coincidencia[1]);
  return Number.isSafeInteger(numero) ? numero : 0;
}

/**
 * Crea el repositorio compartido en memoria de Feria Andina.
 *
 * - Si no recibe `datosIniciales`, precarga los datos semilla de la demo (cooperativa 1
 *   "Manos de la Quebrada", cooperativa 2 de control, usuarios, productos y pedidos iniciales).
 * - Si recibe un objeto `datosIniciales`, carga únicamente las colecciones especificadas
 *   (útil para tests unitarios y de integración aislados).
 */
export function crearRepositorioFeriaEnMemoria(
  datosIniciales?: DatosInicialesRepositorioFeria,
): RepositorioFeria {
  const origen =
    datosIniciales === undefined ? crearDatosSemillaFeria() : datosIniciales;

  const usuariosPorEmail = new Map<string, Usuario>();
  const cooperativas = new Map<number, Cooperativa>();
  const productos = new Map<number, ProductoRegistro>();
  const pedidos = new Map<string, Pedido>();

  for (const usuario of origen.usuarios ?? []) {
    usuariosPorEmail.set(usuario.email.trim().toLowerCase(), { ...usuario });
  }

  for (const cooperativa of origen.cooperativas ?? []) {
    cooperativas.set(cooperativa.id, { ...cooperativa });
  }

  let secuenciaProducto = 0;
  for (const producto of origen.productos ?? []) {
    const registro = normalizarRegistroProducto(producto);
    productos.set(registro.id, registro);
    if (registro.id > secuenciaProducto) {
      secuenciaProducto = registro.id;
    }
  }

  let secuenciaPedido = 0;
  for (const pedido of origen.pedidos ?? []) {
    pedidos.set(pedido.id, clonarPedido(pedido));
    const numeroPedido = extraerSecuenciaPedido(pedido.id);
    if (numeroPedido > secuenciaPedido) {
      secuenciaPedido = numeroPedido;
    }
  }
  if (pedidos.size > secuenciaPedido) {
    secuenciaPedido = pedidos.size;
  }

  return {
    async buscarUsuarioPorEmail(email: string): Promise<Usuario | null> {
      const usuario = usuariosPorEmail.get(email.trim().toLowerCase());
      return usuario ? { ...usuario } : null;
    },

    async buscarCooperativaPorId(id: number): Promise<Cooperativa | null> {
      const cooperativa = cooperativas.get(id);
      return cooperativa ? { ...cooperativa } : null;
    },

    async listarProductosActivos(
      cooperativaId: number,
      pagina: number,
      limite: number,
    ): Promise<readonly Producto[]> {
      const activos = Array.from(productos.values())
        .filter(
          (producto) =>
            producto.cooperativaId === cooperativaId && producto.activo,
        )
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

      const inicio = (pagina - 1) * limite;
      return activos.slice(inicio, inicio + limite).map(aProductoPublico);
    },

    async buscarProductoPorId(id: number): Promise<ProductoRegistro | null> {
      const producto = productos.get(id);
      return producto ? { ...producto } : null;
    },

    async buscarProductoActivoPorId(id: number): Promise<Producto | null> {
      const producto = productos.get(id);
      if (!producto || !producto.activo) {
        return null;
      }
      return aProductoPublico(producto);
    },

    async crearProducto(
      cooperativaId: number,
      entrada: CrearProductoEntrada,
    ): Promise<Producto> {
      secuenciaProducto += 1;
      const nuevoRegistro: ProductoRegistro = {
        id: secuenciaProducto,
        cooperativaId,
        nombre: entrada.nombre,
        precio: entrada.precio,
        stock: entrada.stock,
        categoria: entrada.categoria,
        activo: true,
      };

      productos.set(nuevoRegistro.id, nuevoRegistro);
      return aProductoPublico(nuevoRegistro);
    },

    async actualizarProducto(
      id: number,
      cooperativaId: number,
      entrada: ActualizarProductoEntrada,
    ): Promise<Producto | null> {
      const existente = productos.get(id);
      if (
        !existente ||
        !existente.activo ||
        existente.cooperativaId !== cooperativaId
      ) {
        return null;
      }

      const actualizado: ProductoRegistro = {
        id: existente.id,
        cooperativaId: existente.cooperativaId,
        nombre: entrada.nombre,
        precio: entrada.precio,
        stock: entrada.stock,
        categoria: entrada.categoria,
        activo: true,
      };

      productos.set(id, actualizado);
      return aProductoPublico(actualizado);
    },

    async eliminarProducto(
      id: number,
      cooperativaId: number,
    ): Promise<boolean> {
      const existente = productos.get(id);
      if (
        !existente ||
        !existente.activo ||
        existente.cooperativaId !== cooperativaId
      ) {
        return false;
      }

      existente.activo = false;
      return true;
    },

    async guardarPedidoYDescontarStock(
      datos: DatosNuevoPedido,
    ): Promise<Pedido> {
      for (const item of datos.items) {
        const producto = productos.get(item.productoId);
        if (producto) {
          productos.set(item.productoId, {
            ...producto,
            stock: producto.stock - item.cantidad,
          });
        }
      }

      secuenciaPedido += 1;
      const ahora = new Date().toISOString();
      const nuevoPedido: Pedido = {
        id: generarIdPedido(secuenciaPedido),
        cooperativaId: datos.cooperativaId,
        estado: "recibido",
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

    async listarPedidosPorCooperativa(
      cooperativaId: number,
      estado?: EstadoPedido,
    ): Promise<readonly Pedido[]> {
      return Array.from(pedidos.values())
        .filter((pedido) => {
          if (pedido.cooperativaId !== cooperativaId) {
            return false;
          }
          if (estado !== undefined && pedido.estado !== estado) {
            return false;
          }
          return true;
        })
        .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
        .map(clonarPedido);
    },

    async actualizarEstadoPedido(
      id: string,
      cooperativaId: number,
      nuevoEstado: EstadoPedido,
    ): Promise<Pedido | null> {
      const existente = pedidos.get(id);
      if (!existente || existente.cooperativaId !== cooperativaId) {
        return null;
      }

      const actualizado: Pedido = {
        ...existente,
        estado: nuevoEstado,
        actualizadoEn: new Date().toISOString(),
        items: clonarItems(existente.items),
      };

      pedidos.set(id, clonarPedido(actualizado));
      return actualizado;
    },
  };
}
