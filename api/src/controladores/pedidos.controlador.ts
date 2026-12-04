import type { NextFunction, Request, Response } from "express";
import { ErrorAplicacion } from "../errores/errorAplicacion.js";
import type { RepositorioPedidos } from "../repositorios/pedidos.repositorio.js";
import { crearPedido } from "../servicios/pedidos.servicio.js";
import { validarCrearPedido } from "../validaciones/pedidos.validaciones.js";

/**
 * Extrae y valida la identidad de la cooperativa autenticada desde la cabecera `x-cooperativa-id`.
 */
function extraerCooperativaAutenticada(req: Request): string {
  const cabecera = req.headers["x-cooperativa-id"];
  if (typeof cabecera !== "string" || cabecera.trim().length === 0) {
    throw new ErrorAplicacion(401, "Autenticación requerida");
  }

  return cabecera.trim();
}

/**
 * Controladores HTTP para el recurso de pedidos.
 */
export interface ControladorPedidos {
  crear(req: Request, res: Response, next: NextFunction): Promise<void>;
}

/**
 * Crea el controlador de pedidos conectando Express con control de acceso, validaciones y servicio.
 */
export function crearControladorPedidos(
  repositorio: RepositorioPedidos,
): ControladorPedidos {
  return {
    async crear(
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<void> {
      try {
        const cooperativaAutenticadaId = extraerCooperativaAutenticada(req);
        const entradaValidada = validarCrearPedido(req.body);

        if (entradaValidada.cooperativaId !== cooperativaAutenticadaId) {
          throw new ErrorAplicacion(404, "Cooperativa no encontrada");
        }

        const pedidoCreado = await crearPedido(repositorio, entradaValidada);
        res.status(201).json(pedidoCreado);
      } catch (error: unknown) {
        next(error);
      }
    },
  };
}
