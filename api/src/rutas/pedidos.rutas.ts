import { Router } from "express";
import { crearControladorPedidos } from "../controladores/pedidos.controlador.js";
import type { RepositorioPedidos } from "../repositorios/pedidos.repositorio.js";

/**
 * Crea el router de Express para el recurso de pedidos (montado bajo `/api`):
 * - `POST /pedidos`: confirmación de pedido por comprador con control de stock `409` (RF3).
 * - `GET /pedidos`: listado de pedidos propios de la cooperativa autenticada (RF4).
 * - `PATCH /pedidos/:id/estado`: transición estricta `recibido -> preparado -> entregado` (RF4).
 */
export function crearRutasPedidos(repositorio: RepositorioPedidos): Router {
  const router = Router();
  const controlador = crearControladorPedidos(repositorio);

  router.get("/pedidos", (req, res, next) => controlador.listar(req, res, next));
  router.post("/pedidos", (req, res, next) => controlador.crear(req, res, next));
  router.patch("/pedidos/:id/estado", (req, res, next) =>
    controlador.cambiarEstado(req, res, next),
  );

  return router;
}
