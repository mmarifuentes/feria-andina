import type { NextFunction, Request, Response } from "express";
import {
  requerirComprador,
  requerirCooperativa,
} from "../middlewares/autenticacion.js";
import type { RepositorioPedidos } from "../repositorios/pedidos.repositorio.js";
import {
  cambiarEstadoPedido,
  crearPedido,
  listarPedidosDeCooperativa,
} from "../servicios/pedidos.servicio.js";
import {
  validarCambiarEstadoPedido,
  validarCrearPedido,
  validarFiltroEstadoPedido,
  validarIdPedidoParametro,
} from "../validaciones/pedidos.validaciones.js";

/**
 * Controladores HTTP para el recurso de pedidos (RF3 y RF4).
 */
export interface ControladorPedidos {
  crear(req: Request, res: Response, next: NextFunction): Promise<void>;
  listar(req: Request, res: Response, next: NextFunction): Promise<void>;
  cambiarEstado(req: Request, res: Response, next: NextFunction): Promise<void>;
}

/**
 * Crea el controlador de pedidos conectando Express con control de acceso por rol,
 * validaciones de entrada y servicios de negocio.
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
        requerirComprador(req, "Solo un comprador puede crear pedidos");
        const entradaValidada = validarCrearPedido(req.body);
        const pedidoCreado = await crearPedido(repositorio, entradaValidada);
        res.status(201).json(pedidoCreado);
      } catch (error: unknown) {
        next(error);
      }
    },

    async listar(
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<void> {
      try {
        const sesion = requerirCooperativa(
          req,
          "Solo una cooperativa puede listar pedidos",
        );
        const estadoFiltro = validarFiltroEstadoPedido(req.query);
        const pedidos = await listarPedidosDeCooperativa(
          repositorio,
          sesion.cooperativaId,
          estadoFiltro,
        );
        res.status(200).json(pedidos);
      } catch (error: unknown) {
        next(error);
      }
    },

    async cambiarEstado(
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<void> {
      try {
        const sesion = requerirCooperativa(
          req,
          "Solo una cooperativa puede cambiar el estado de un pedido",
        );
        const pedidoId = validarIdPedidoParametro(req.params.id);
        const entradaValidada = validarCambiarEstadoPedido(req.body);
        const pedidoActualizado = await cambiarEstadoPedido(
          repositorio,
          pedidoId,
          sesion.cooperativaId,
          entradaValidada,
        );
        res.status(200).json(pedidoActualizado);
      } catch (error: unknown) {
        next(error);
      }
    },
  };
}
