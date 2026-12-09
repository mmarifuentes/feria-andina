import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { iniciarSesion, type RepositorioAuth } from "./auth.servicio.js";
import { validarLoginEntrada } from "./auth.validaciones.js";

/**
 * Crea el router de Express para el módulo de autenticación (`POST /api/auth/login`, RF1).
 */
export function crearRutasAuth(repositorio: RepositorioAuth): Router {
  const router = Router();

  router.post(
    "/auth/login",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const entrada = validarLoginEntrada(req.body);
        const respuesta = await iniciarSesion(repositorio, entrada);
        res.status(200).json(respuesta);
      } catch (error: unknown) {
        next(error);
      }
    },
  );

  return router;
}
