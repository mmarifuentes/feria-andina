/**
 * Roles válidos de usuarios en Feria Andina (RF1).
 */
export type RolUsuario = "cooperativa" | "comprador";

/**
 * Representación interna de un usuario registrado en el sistema.
 */
export interface Usuario {
  readonly id: string;
  readonly nombre: string;
  readonly email: string;
  readonly clave: string;
  readonly rol: RolUsuario;
  readonly cooperativaId: number | null;
}

/**
 * Perfil público de un usuario autenticado (nunca expone la clave).
 */
export interface UsuarioAutenticado {
  readonly id: string;
  readonly nombre: string;
  readonly email: string;
  readonly rol: RolUsuario;
  readonly cooperativaId: number | null;
}

/**
 * Credenciales validadas para `POST /api/auth/login`.
 */
export interface LoginEntrada {
  readonly email: string;
  readonly clave: string;
}

/**
 * Respuesta devuelta por `POST /api/auth/login`.
 */
export interface LoginRespuesta {
  readonly usuario: UsuarioAutenticado;
}

/**
 * Cooperativa productora registrada en Feria Andina.
 */
export interface Cooperativa {
  readonly id: number;
  readonly nombre: string;
  readonly creadaEn: string;
}

/**
 * Producto activo ofrecido por una cooperativa (RF2).
 */
export interface Producto {
  readonly id: number;
  readonly cooperativaId: number;
  readonly nombre: string;
  /** Precio unitario expresado en pesos (> 0). */
  readonly precio: number;
  /** Unidades disponibles en inventario (entero >= 0). */
  readonly stock: number;
  readonly categoria: string;
}

/**
 * Registro persistido de producto que incluye el indicador de baja lógica.
 */
export interface ProductoRegistro extends Producto {
  activo: boolean;
}

/**
 * Datos validados para dar de alta un producto (`POST /api/productos`).
 */
export interface CrearProductoEntrada {
  readonly nombre: string;
  readonly precio: number;
  readonly stock: number;
  readonly categoria: string;
}

/**
 * Datos validados para modificar un producto (`PUT /api/productos/:id`).
 */
export interface ActualizarProductoEntrada {
  readonly nombre: string;
  readonly precio: number;
  readonly stock: number;
  readonly categoria: string;
}

/**
 * Confirmación de baja lógica devuelta por `DELETE /api/productos/:id`.
 */
export interface ProductoEliminadoRespuesta {
  readonly mensaje: string;
  readonly id: number;
}

/**
 * Totales acumulados del panel de ventas de una cooperativa (RF5).
 */
export interface ResumenVentas {
  readonly totalPedidos: number;
  readonly totalUnidades: number;
  readonly montoTotal: number;
}

/**
 * Ventas agregadas por producto para una cooperativa (RF5).
 */
export interface VentaPorProducto {
  readonly productoId: number;
  readonly nombre: string;
  readonly unidadesVendidas: number;
  readonly montoTotal: number;
}

/**
 * Ventas agregadas por mes (`YYYY-MM`) para una cooperativa (RF5).
 */
export interface VentaPorMes {
  readonly mes: string;
  readonly cantidadPedidos: number;
  readonly unidadesVendidas: number;
  readonly montoTotal: number;
}

/**
 * Respuesta completa del panel de ventas (`GET /api/ventas`).
 */
export interface PanelVentasRespuesta {
  readonly cooperativaId: number;
  readonly resumen: ResumenVentas;
  readonly porProducto: readonly VentaPorProducto[];
  readonly porMes: readonly VentaPorMes[];
}
