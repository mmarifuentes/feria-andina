import type { NextFunction, Request, Response } from "express";

/**
 * Orígenes locales habilitados para el frontend de desarrollo de Feria Andina.
 */
const ORIGENES_PERMITIDOS: ReadonlySet<string> = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

/**
 * Middleware CORS sin dependencias externas que habilita peticiones desde el frontend local
 * (`http://localhost:5173`) incluyendo cabeceras de autenticación `x-usuario-rol` y `x-cooperativa-id`.
 */
export function middlewareCorsLocal(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const origen = req.headers.origin;

  if (typeof origen === "string" && ORIGENES_PERMITIDOS.has(origen)) {
    res.setHeader("Access-Control-Allow-Origin", origen);
    res.setHeader("Vary", "Origin");
  }

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, x-usuario-rol, x-cooperativa-id",
  );

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  next();
}
