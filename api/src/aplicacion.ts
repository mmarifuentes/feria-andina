import express from "express";
import type { Express } from "express";
import { Pool } from "pg";
import { manejadorErrores } from "./middlewares/manejadorErrores.js";
import { crearRutasProductos } from "./productos/productos.rutas.js";
import type { EjecutorConsulta } from "./productos/productos.servicio.js";
import {
  crearRepositorioPedidosEnMemoria,
  type RepositorioPedidos,
} from "./repositorios/pedidos.repositorio.js";
import { crearRutasPedidos } from "./rutas/pedidos.rutas.js";

/**
 * Crea y configura una instancia de Express con el middleware JSON,
 * las rutas de productos y pedidos bajo `/api` y el manejador centralizado de errores.
 *
 * @param ejecutor Ejecutor de consultas SQL opcional. Si no se provee, crea un `Pool` de `pg`.
 * @param repositorioPedidos Repositorio de pedidos opcional. Si no se provee, crea uno en memoria.
 * @returns Instancia configurada de Express lista para usarse o testearse sin abrir puerto.
 */
export function crearAplicacion(
  ejecutor?: EjecutorConsulta,
  repositorioPedidos?: RepositorioPedidos,
): Express {
  const ejecutorActivo: EjecutorConsulta = ejecutor ?? new Pool();
  const repositorioActivo: RepositorioPedidos =
    repositorioPedidos ?? crearRepositorioPedidosEnMemoria();
  const app = express();

  app.use(express.json());
  app.use("/api", crearRutasProductos(ejecutorActivo));
  app.use("/api", crearRutasPedidos(repositorioActivo));
  app.use(manejadorErrores);

  return app;
}

/**
 * Instancia predeterminada de la aplicación Express de Feria Andina.
 */
export const aplicacion: Express = crearAplicacion();
