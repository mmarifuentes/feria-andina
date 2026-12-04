import type { NextFunction, Request, Response } from "express";
import type { RepositorioPedidos } from "../repositorios/pedidos.repositorio.js";
import { crearPedido } from "../servicios/pedidos.servicio.js";
import { validarCrearPedido } from "../validaciones/pedidos.validaciones.js";

/**
 * Controladores HTTP para el recurso de pedidos.
 */
export interface ControladorPedidos {
  crear(req: Request, res: Response, next: NextFunction): Promise<void>;
}

/**
 * Crea el controlador de pedidos conectando Express con validaciones y servicio.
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
        const entradaValidada = validarCrearPedido(req.body);
        const pedidoCreado = await crearPedido(repositorio, entradaValidada);
        res.status(201).json(pedidoCreado);
      } catch (error: unknown) {
        next(error);
      }
    },
  };
}
