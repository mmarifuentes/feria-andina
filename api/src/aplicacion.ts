import express from "express";
import type { Express } from "express";
import { crearRutasAuth } from "./auth/auth.rutas.js";
import { middlewareCorsLocal } from "./middlewares/cors.js";
import { manejadorErrores } from "./middlewares/manejadorErrores.js";
import { crearRutasProductos } from "./productos/productos.rutas.js";
import type {
  EjecutorConsulta,
  ProductoListado,
} from "./productos/productos.servicio.js";
import {
  crearRepositorioFeriaEnMemoria,
  type RepositorioFeria,
} from "./repositorios/feria.repositorio.js";
import { crearRutasPedidos } from "./rutas/pedidos.rutas.js";
import { crearRutasVentas } from "./ventas/ventas.rutas.js";

/**
 * Crea y configura una instancia de Express con el middleware JSON,
 * las rutas de RF1 a RF5 bajo `/api` (auth, productos, pedidos y ventas)
 * y el manejador centralizado de errores.
 *
 * @param ejecutor Ejecutor SQL opcional para `GET /api/productos` (PostgreSQL o mock en tests).
 * @param repositorio Repositorio compartido opcional. Si se omite, crea uno en memoria
 *                    precargado con los datos semilla de Feria Andina.
 * @returns Instancia configurada de Express lista para usarse o testearse sin abrir puerto.
 */
export function crearAplicacion(
  ejecutor?: EjecutorConsulta<ProductoListado>,
  repositorio?: RepositorioFeria,
): Express {
  const repositorioActivo: RepositorioFeria =
    repositorio ?? crearRepositorioFeriaEnMemoria();
  const app = express();

  app.use(middlewareCorsLocal);
  app.use(express.json());
  app.use("/api", crearRutasAuth(repositorioActivo));
  app.use("/api", crearRutasProductos(repositorioActivo, ejecutor));
  app.use("/api", crearRutasPedidos(repositorioActivo));
  app.use("/api", crearRutasVentas(repositorioActivo));
  app.use(manejadorErrores);

  return app;
}

/**
 * Instancia predeterminada de la aplicación Express de Feria Andina.
 */
export const aplicacion: Express = crearAplicacion();
