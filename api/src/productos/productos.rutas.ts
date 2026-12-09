import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import {
  parsearEnteroPositivoCadena,
  requerirCooperativa,
} from "../middlewares/autenticacion.js";
import {
  actualizarProducto,
  crearProducto,
  eliminarProducto,
  listarProductosDesdeRepositorio,
  listarProductosPorCooperativa,
  type EjecutorConsulta,
  type ProductoListado,
  type RepositorioProductos,
} from "./productos.servicio.js";
import {
  validarDatosProducto,
  validarIdProductoParametro,
} from "./productos.validaciones.js";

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
 */
export function parsearEnteroPositivo(valor: unknown): number | null {
  return parsearEnteroPositivoCadena(valor);
}

/**
 * Valida los parámetros de consulta `cooperativaId` y `pagina` para `GET /api/productos`.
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

const MENSAJE_SOLO_COOPERATIVA_PRODUCTOS =
  "Solo una cooperativa puede gestionar productos";

/**
 * Crea y devuelve el router de Express para el recurso de productos (RF2):
 * - `GET /productos`: catálogo paginado de productos activos por `cooperativaId`.
 * - `POST /productos`: alta de producto para la cooperativa autenticada (`201`).
 * - `PUT /productos/:id`: modificación de producto propio (`200`, `404` si es de otra cooperativa).
 * - `DELETE /productos/:id`: baja lógica de producto propio (`200`, `404` si es de otra cooperativa).
 */
export function crearRutasProductos(
  repositorio: RepositorioProductos,
  ejecutor?: EjecutorConsulta<ProductoListado>,
): Router {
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
        const productos =
          ejecutor !== undefined
            ? await listarProductosPorCooperativa(
                ejecutor,
                validacion.datos.cooperativaId,
                validacion.datos.pagina,
              )
            : await listarProductosDesdeRepositorio(
                repositorio,
                validacion.datos.cooperativaId,
                validacion.datos.pagina,
              );
        res.status(200).json(productos);
      } catch (error: unknown) {
        next(error);
      }
    },
  );

  router.post(
    "/productos",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const sesion = requerirCooperativa(
          req,
          MENSAJE_SOLO_COOPERATIVA_PRODUCTOS,
        );
        const entrada = validarDatosProducto(req.body);
        const creado = await crearProducto(
          repositorio,
          sesion.cooperativaId,
          entrada,
        );
        res.status(201).json(creado);
      } catch (error: unknown) {
        next(error);
      }
    },
  );

  router.put(
    "/productos/:id",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const sesion = requerirCooperativa(
          req,
          MENSAJE_SOLO_COOPERATIVA_PRODUCTOS,
        );
        const id = validarIdProductoParametro(req.params.id);
        const entrada = validarDatosProducto(req.body);
        const actualizado = await actualizarProducto(
          repositorio,
          id,
          sesion.cooperativaId,
          entrada,
        );
        res.status(200).json(actualizado);
      } catch (error: unknown) {
        next(error);
      }
    },
  );

  router.delete(
    "/productos/:id",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const sesion = requerirCooperativa(
          req,
          MENSAJE_SOLO_COOPERATIVA_PRODUCTOS,
        );
        const id = validarIdProductoParametro(req.params.id);
        const respuesta = await eliminarProducto(
          repositorio,
          id,
          sesion.cooperativaId,
        );
        res.status(200).json(respuesta);
      } catch (error: unknown) {
        next(error);
      }
    },
  );

  return router;
}
