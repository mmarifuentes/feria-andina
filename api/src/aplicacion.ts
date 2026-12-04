import express from "express";
import type {
  ErrorRequestHandler,
  Express,
  NextFunction,
  Request,
  Response,
} from "express";
import { Pool } from "pg";
import { crearRutasProductos } from "./productos/productos.rutas.js";
import type { EjecutorConsulta } from "./productos/productos.servicio.js";

/**
 * Middleware centralizado de manejo de errores de Express.
 *
 * Responde siempre con estado HTTP 500 y un mensaje genérico en español,
 * evitando exponer trazas de pila o detalles internos de PostgreSQL.
 */
const manejarErrorInterno: ErrorRequestHandler = (
  _error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  res.status(500).json({ error: "Error interno del servidor" });
};

/**
 * Crea y configura una instancia de Express con el middleware JSON,
 * las rutas de productos bajo `/api` y el manejador de errores internos.
 *
 * @param ejecutor Ejecutor de consultas SQL opcional. Si no se provee, crea un `Pool` de `pg`.
 * @returns Instancia configurada de Express lista para usarse o testearse sin abrir puerto.
 */
export function crearAplicacion(ejecutor?: EjecutorConsulta): Express {
  const ejecutorActivo: EjecutorConsulta = ejecutor ?? new Pool();
  const app = express();

  app.use(express.json());
  app.use("/api", crearRutasProductos(ejecutorActivo));
  app.use(manejarErrorInterno);

  return app;
}

/**
 * Instancia predeterminada de la aplicación Express de Feria Andina.
 */
export const aplicacion: Express = crearAplicacion();
