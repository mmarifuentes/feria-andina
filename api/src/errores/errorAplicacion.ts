/**
 * Códigos HTTP de error de negocio soportados por el contrato de la API.
 */
export type CodigoErrorHttp = 400 | 401 | 403 | 404 | 409;

/**
 * Error tipado de aplicación para desacoplar las reglas de negocio de Express.
 */
export class ErrorAplicacion extends Error {
  public readonly codigoEstado: CodigoErrorHttp;

  constructor(codigoEstado: CodigoErrorHttp, mensaje: string) {
    super(mensaje);
    this.name = "ErrorAplicacion";
    this.codigoEstado = codigoEstado;
  }
}
