import { Router } from "express";
import { crearControladorPedidos } from "../controladores/pedidos.controlador.js";
import type { RepositorioPedidos } from "../repositorios/pedidos.repositorio.js";

/**
 * Crea el router de Express para el recurso de pedidos (montado bajo `/api`).
 *
 * Registra `POST /pedidos` (`POST /api/pedidos`) cumpliendo el contrato de `docs/api-pedidos.md`.
 */
export function crearRutasPedidos(repositorio: RepositorioPedidos): Router {
  const router = Router();
  const controlador = crearControladorPedidos(repositorio);

  router.post("/pedidos", (req, res, next) => controlador.crear(req, res, next));

  return router;
}
