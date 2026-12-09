import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { requerirCooperativa } from "../middlewares/autenticacion.js";
import {
  obtenerPanelVentas,
  type RepositorioVentas,
} from "./ventas.servicio.js";

/**
 * Crea el router de Express para el panel de ventas por producto y por mes (`GET /api/ventas`, RF5).
 */
export function crearRutasVentas(repositorio: RepositorioVentas): Router {
  const router = Router();

  router.get(
    "/ventas",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const sesion = requerirCooperativa(
          req,
          "Solo una cooperativa puede consultar el panel de ventas",
        );
        const panel = await obtenerPanelVentas(
          repositorio,
          sesion.cooperativaId,
        );
        res.status(200).json(panel);
      } catch (error: unknown) {
        next(error);
      }
    },
  );

  return router;
}
