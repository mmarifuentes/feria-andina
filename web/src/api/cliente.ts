import type {
  CrearPedidoEntrada,
  DatosProductoEntrada,
  EstadoPedido,
  PanelVentasRespuesta,
  Pedido,
  Producto,
  ProductoEliminadoRespuesta,
  SesionCabeceras,
  UsuarioAutenticado,
} from "../types.js";

/**
 * URL base de la API REST local de Feria Andina.
 */
export const URL_BASE_API = "http://localhost:3001/api";

interface RespuestaErrorApi {
  readonly error?: unknown;
}

interface RespuestaLoginApi {
  readonly usuario: UsuarioAutenticado;
}

/**
 * Error tipado devuelto por el cliente HTTP al recibir una respuesta `4xx`/`5xx`
 * o un fallo de red.
 */
export class ErrorApi extends Error {
  public readonly codigoEstado: number;

  constructor(codigoEstado: number, mensaje: string) {
    super(mensaje);
    this.name = "ErrorApi";
    this.codigoEstado = codigoEstado;
  }
}

/**
 * Extrae el mensaje en español del contrato `{ "error": string }`.
 */
export function extraerMensajeErrorApi(
  cuerpo: unknown,
  mensajeRespaldo: string,
): string {
  if (typeof cuerpo === "object" && cuerpo !== null && "error" in cuerpo) {
    const posibleError = (cuerpo as RespuestaErrorApi).error;
    if (typeof posibleError === "string" && posibleError.trim().length > 0) {
      return posibleError;
    }
  }
  return mensajeRespaldo;
}

/**
 * Construye las cabeceras HTTP incluyendo automáticamente `x-usuario-rol`
 * y `x-cooperativa-id` cuando existe sesión activa.
 */
export function construirCabecerasApi(
  sesion?: SesionCabeceras | null,
  tieneCuerpo: boolean = false,
): Record<string, string> {
  const cabeceras: Record<string, string> = {};

  if (tieneCuerpo) {
    cabeceras["Content-Type"] = "application/json";
  }

  if (sesion) {
    cabeceras["x-usuario-rol"] = sesion.rol;
    if (sesion.cooperativaId !== null) {
      cabeceras["x-cooperativa-id"] = String(sesion.cooperativaId);
    }
  }

  return cabeceras;
}

interface OpcionesPeticion {
  readonly metodo?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  readonly sesion?: SesionCabeceras | null;
  readonly cuerpo?: unknown;
  readonly mensajeErrorRespaldo: string;
}

/**
 * Ejecuta una petición HTTP tipada contra `URL_BASE_API` y convierte respuestas
 * `400`, `401`, `403`, `404`, `409` y `500` en `ErrorApi` usando `{ "error": string }`.
 */
async function solicitarApi<TRespuesta>(
  ruta: string,
  opciones: OpcionesPeticion,
): Promise<TRespuesta> {
  const tieneCuerpo = opciones.cuerpo !== undefined;
  const cabeceras = construirCabecerasApi(opciones.sesion, tieneCuerpo);

  let respuesta: Response;
  try {
    const init: RequestInit = {
      method: opciones.metodo ?? "GET",
      headers: cabeceras,
    };
    if (tieneCuerpo) {
      init.body = JSON.stringify(opciones.cuerpo);
    }
    respuesta = await fetch(`${URL_BASE_API}${ruta}`, init);
  } catch {
    throw new ErrorApi(
      0,
      "No se pudo conectar con la API de Feria Andina en http://localhost:3001",
    );
  }

  let cuerpoJson: unknown = null;
  try {
    cuerpoJson = await respuesta.json();
  } catch {
    cuerpoJson = null;
  }

  if (!respuesta.ok) {
    const mensaje = extraerMensajeErrorApi(
      cuerpoJson,
      opciones.mensajeErrorRespaldo,
    );
    throw new ErrorApi(respuesta.status, mensaje);
  }

  return cuerpoJson as TRespuesta;
}

/**
 * Inicia sesión con email y clave (`POST /api/auth/login`, RF1).
 */
export async function iniciarSesionApi(
  email: string,
  clave: string,
): Promise<UsuarioAutenticado> {
  const respuesta = await solicitarApi<RespuestaLoginApi>("/auth/login", {
    metodo: "POST",
    cuerpo: { email, clave },
    mensajeErrorRespaldo: "No se pudo iniciar sesión",
  });
  return respuesta.usuario;
}

/**
 * Lista los productos activos de una cooperativa (`GET /api/productos?cooperativaId=...`, RF2).
 */
export async function listarProductosApi(
  cooperativaId: number,
  pagina: number = 1,
): Promise<Producto[]> {
  return solicitarApi<Producto[]>(
    `/productos?cooperativaId=${cooperativaId}&pagina=${pagina}`,
    {
      metodo: "GET",
      mensajeErrorRespaldo: "No se pudieron cargar los productos del catálogo",
    },
  );
}

/**
 * Crea un producto para la cooperativa autenticada (`POST /api/productos`, RF2).
 */
export async function crearProductoApi(
  sesion: SesionCabeceras,
  datos: DatosProductoEntrada,
): Promise<Producto> {
  return solicitarApi<Producto>("/productos", {
    metodo: "POST",
    sesion,
    cuerpo: datos,
    mensajeErrorRespaldo: "No se pudo crear el producto",
  });
}

/**
 * Modifica un producto propio de la cooperativa (`PUT /api/productos/:id`, RF2).
 */
export async function actualizarProductoApi(
  sesion: SesionCabeceras,
  id: number,
  datos: DatosProductoEntrada,
): Promise<Producto> {
  return solicitarApi<Producto>(`/productos/${id}`, {
    metodo: "PUT",
    sesion,
    cuerpo: datos,
    mensajeErrorRespaldo: "No se pudo actualizar el producto",
  });
}

/**
 * Da de baja lógica un producto propio de la cooperativa (`DELETE /api/productos/:id`, RF2).
 */
export async function eliminarProductoApi(
  sesion: SesionCabeceras,
  id: number,
): Promise<ProductoEliminadoRespuesta> {
  return solicitarApi<ProductoEliminadoRespuesta>(`/productos/${id}`, {
    metodo: "DELETE",
    sesion,
    mensajeErrorRespaldo: "No se pudo dar de baja el producto",
  });
}

/**
 * Confirma un pedido de comprador (`POST /api/pedidos`, RF3).
 */
export async function crearPedidoApi(
  sesion: SesionCabeceras,
  datos: CrearPedidoEntrada,
): Promise<Pedido> {
  return solicitarApi<Pedido>("/pedidos", {
    metodo: "POST",
    sesion,
    cuerpo: datos,
    mensajeErrorRespaldo: "No se pudo confirmar el pedido",
  });
}

/**
 * Lista los pedidos de la cooperativa autenticada (`GET /api/pedidos`, RF4).
 */
export async function listarPedidosApi(
  sesion: SesionCabeceras,
  estado?: EstadoPedido,
): Promise<Pedido[]> {
  const sufijo = estado !== undefined ? `?estado=${estado}` : "";
  return solicitarApi<Pedido[]>(`/pedidos${sufijo}`, {
    metodo: "GET",
    sesion,
    mensajeErrorRespaldo: "No se pudieron cargar los pedidos",
  });
}

/**
 * Avanza el estado de un pedido propio (`PATCH /api/pedidos/:id/estado`, RF4).
 */
export async function cambiarEstadoPedidoApi(
  sesion: SesionCabeceras,
  pedidoId: string,
  estado: EstadoPedido,
): Promise<Pedido> {
  return solicitarApi<Pedido>(`/pedidos/${pedidoId}/estado`, {
    metodo: "PATCH",
    sesion,
    cuerpo: { estado },
    mensajeErrorRespaldo: "No se pudo actualizar el estado del pedido",
  });
}

/**
 * Consulta el panel de ventas agrupadas por producto y por mes (`GET /api/ventas`, RF5).
 */
export async function obtenerPanelVentasApi(
  sesion: SesionCabeceras,
): Promise<PanelVentasRespuesta> {
  return solicitarApi<PanelVentasRespuesta>("/ventas", {
    metodo: "GET",
    sesion,
    mensajeErrorRespaldo: "No se pudo cargar el panel de ventas",
  });
}
