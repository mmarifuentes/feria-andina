import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import {
  listarProductosPorCooperativa,
  type EjecutorConsulta,
} from "./productos.servicio.js";

/**
 * Parámetros validados para listar productos de una cooperativa.
 */
export interface ParametrosListadoProductos {
  readonly cooperativaId: number;
  readonly pagina: number;
}

/**
 * Resultado discriminado de la validación de query params del listado de productos.
 */
export type ResultadoValidacionListado =
  | {
      readonly valido: true;
      readonly datos: ParametrosListadoProductos;
    }
  | {
      readonly valido: false;
      readonly error: string;
    };

/**
 * Parsea un valor proveniente de la query string como número entero positivo (`>= 1`).
 *
 * Rechaza valores ausentes, arreglos, cadenas vacías, decimales, signos negativos,
 * el cero y números fuera del rango entero seguro de JavaScript.
 *
 * @param valor Valor sin validar recibido en `req.query`.
 * @returns El número entero positivo si es válido, o `null` en caso contrario.
 */
export function parsearEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) {
    return null;
  }

  const numero = Number(valor);
  if (!Number.isSafeInteger(numero) || numero < 1) {
    return null;
  }

  return numero;
}

/**
 * Valida los parámetros de consulta `cooperativaId` y `pagina` para `GET /api/productos`.
 *
 * - `cooperativaId`: obligatorio, debe ser un entero positivo (`>= 1`).
 * - `pagina`: opcional, por defecto `1`; si se envía, debe ser un entero `>= 1`.
 *
 * @param consulta Objeto `req.query` de Express.
 * @returns Objeto discriminado indicando validez y los parámetros parseados o el mensaje de error en español.
 */
export function validarParametrosListadoProductos(
  consulta: Request["query"],
): ResultadoValidacionListado {
  if (consulta.cooperativaId === undefined) {
    return {
      valido: false,
      error: "El parámetro cooperativaId es obligatorio",
    };
  }

  const cooperativaId = parsearEnteroPositivo(consulta.cooperativaId);
  if (cooperativaId === null) {
    return {
      valido: false,
      error: "El parámetro cooperativaId debe ser un entero positivo",
    };
  }

  if (consulta.pagina === undefined) {
    return {
      valido: true,
      datos: { cooperativaId, pagina: 1 },
    };
  }

  const pagina = parsearEnteroPositivo(consulta.pagina);
  if (pagina === null) {
    return {
      valido: false,
      error: "El parámetro pagina debe ser un entero mayor o igual a 1",
    };
  }

  return {
    valido: true,
    datos: { cooperativaId, pagina },
  };
}

/**
 * Crea y devuelve el router de Express para el recurso de productos.
 *
 * Registra el endpoint `GET /productos` (montado bajo `/api` como `GET /api/productos`):
 * - **Parámetros de consulta (query):**
 *   - `cooperativaId` (obligatorio): entero positivo que identifica a la cooperativa.
 *   - `pagina` (opcional, por defecto `1`): entero mayor o igual a 1 para paginar de a 20 resultados.
 * - **Respuestas:**
 *   - `200 OK`: arreglo JSON con los productos (`id`, `nombre`, `precio`, `stock`, `categoria`) ordenados por `nombre`.
 *   - `400 Bad Request`: `{ "error": string }` cuando `cooperativaId` o `pagina` son inválidos.
 *   - `500 Internal Server Error`: delega fallos inesperados (como errores de PostgreSQL) a `next(error)`
 *     para que el middleware de errores responda con un mensaje genérico sin exponer detalles técnicos.
 *
 * @param ejecutor Ejecutor de consultas SQL parametrizadas (por ejemplo, una instancia de `Pool` de `pg`).
 * @returns Router de Express configurado con las rutas de productos.
 */
export function crearRutasProductos(ejecutor: EjecutorConsulta): Router {
  const router = Router();

  router.get(
    "/productos",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      const validacion = validarParametrosListadoProductos(req.query);

      if (!validacion.valido) {
        res.status(400).json({ error: validacion.error });
        return;
      }

      try {
        const productos = await listarProductosPorCooperativa(
          ejecutor,
          validacion.datos.cooperativaId,
          validacion.datos.pagina,
        );
        res.status(200).json(productos);
      } catch (error: unknown) {
        next(error);
      }
    },
  );

  return router;
}
