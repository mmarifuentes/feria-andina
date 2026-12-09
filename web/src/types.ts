/**
 * Roles disponibles en Feria Andina (RF1).
 */
export type RolUsuario = "cooperativa" | "comprador";

/**
 * Perfil del usuario autenticado devuelto por `POST /api/auth/login`.
 */
export interface UsuarioAutenticado {
  readonly id: string;
  readonly nombre: string;
  readonly email: string;
  readonly rol: RolUsuario;
  readonly cooperativaId: number | null;
}

/**
 * Datos mínimos de sesión necesarios para adjuntar cabeceras HTTP de autenticación.
 */
export interface SesionCabeceras {
  readonly rol: RolUsuario;
  readonly cooperativaId: number | null;
}

/**
 * Opción de cooperativa disponible para el selector del comprador.
 */
export interface CooperativaOpcion {
  readonly id: number;
  readonly nombre: string;
}

/**
 * Cooperativas precargadas en el MVP de Feria Andina.
 */
export const COOPERATIVAS_DISPONIBLES: readonly CooperativaOpcion[] = [
  { id: 1, nombre: "Manos de la Quebrada" },
  { id: 2, nombre: "Sabores de los Valles" },
];

/**
 * Representa un producto disponible en el catálogo de una cooperativa de Feria Andina.
 */
export interface Producto {
  readonly id: number;
  readonly cooperativaId?: number;
  readonly nombre: string;
  readonly precio: number;
  readonly stock: number;
  readonly categoria: string;
}

/**
 * Datos de entrada para crear o editar un producto (RF2).
 */
export interface DatosProductoEntrada {
  readonly nombre: string;
  readonly precio: number;
  readonly stock: number;
  readonly categoria: string;
}

/**
 * Confirmación de baja lógica de un producto (`DELETE /api/productos/:id`).
 */
export interface ProductoEliminadoRespuesta {
  readonly mensaje: string;
  readonly id: number;
}

/**
 * Estados unificados del ciclo de vida de un pedido (RF3 y RF4).
 */
export type EstadoPedido = "recibido" | "preparado" | "entregado";

/**
 * Línea de producto dentro de un pedido confirmado.
 */
export interface ItemPedido {
  readonly productoId: number;
  readonly cantidad: number;
  readonly precioUnitario: number;
  readonly subtotal: number;
}

/**
 * Pedido registrado en Feria Andina.
 */
export interface Pedido {
  readonly id: string;
  readonly cooperativaId: number;
  readonly estado: EstadoPedido;
  readonly items: readonly ItemPedido[];
  readonly total: number;
  readonly creadoEn: string;
  readonly actualizadoEn: string;
}

/**
 * Cuerpo de entrada para confirmar un pedido (`POST /api/pedidos`).
 */
export interface CrearPedidoEntrada {
  readonly cooperativaId: number;
  readonly items: readonly {
    readonly productoId: number;
    readonly cantidad: number;
  }[];
}

/**
 * Totales acumulados del panel de ventas (RF5).
 */
export interface ResumenVentas {
  readonly totalPedidos: number;
  readonly totalUnidades: number;
  readonly montoTotal: number;
}

/**
 * Ventas agregadas por producto (RF5).
 */
export interface VentaPorProducto {
  readonly productoId: number;
  readonly nombre: string;
  readonly unidadesVendidas: number;
  readonly montoTotal: number;
}

/**
 * Ventas agregadas por mes `YYYY-MM` (RF5).
 */
export interface VentaPorMes {
  readonly mes: string;
  readonly cantidadPedidos: number;
  readonly unidadesVendidas: number;
  readonly montoTotal: number;
}

/**
 * Respuesta completa de `GET /api/ventas` (RF5).
 */
export interface PanelVentasRespuesta {
  readonly cooperativaId: number;
  readonly resumen: ResumenVentas;
  readonly porProducto: readonly VentaPorProducto[];
  readonly porMes: readonly VentaPorMes[];
}
