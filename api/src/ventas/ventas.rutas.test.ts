import type { QueryResultRow } from "pg";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { crearAplicacion } from "../aplicacion.js";
import type { EjecutorConsulta } from "../productos/productos.servicio.js";
import { crearRepositorioFeriaEnMemoria } from "../repositorios/feria.repositorio.js";
import {
  CONSULTA_VENTAS_POR_MES,
  CONSULTA_VENTAS_POR_PRODUCTO,
  obtenerVentasPorMesSql,
  obtenerVentasPorProductoSql,
  type FilaVentaPorMes,
  type FilaVentaPorProducto,
} from "./ventas.servicio.js";

function crearEjecutorMock<TFila extends QueryResultRow>(
  filas: readonly TFila[],
): {
  readonly ejecutor: EjecutorConsulta<TFila>;
  readonly consultaEspia: ReturnType<
    typeof vi.fn<EjecutorConsulta<TFila>["query"]>
  >;
} {
  const consultaEspia = vi.fn<EjecutorConsulta<TFila>["query"]>(async () => ({
    rows: filas,
  }));
  return {
    ejecutor: { query: consultaEspia },
    consultaEspia,
  };
}

describe("Consultas SQL parametrizadas del panel de ventas (RF5)", () => {
  it("ejecuta CONSULTA_VENTAS_POR_PRODUCTO y CONSULTA_VENTAS_POR_MES parametrizadas con $1", async () => {
    const filasProducto: FilaVentaPorProducto[] = [
      {
        productoId: 10,
        nombre: "Miel de montaña",
        unidadesVendidas: 5,
        montoTotal: 22500,
      },
    ];
    const filasMes: FilaVentaPorMes[] = [
      {
        mes: "2026-12",
        cantidadPedidos: 2,
        unidadesVendidas: 5,
        montoTotal: 22500,
      },
    ];

    const mockProducto = crearEjecutorMock(filasProducto);
    const mockMes = crearEjecutorMock(filasMes);

    const porProducto = await obtenerVentasPorProductoSql(
      mockProducto.ejecutor,
      1,
    );
    const porMes = await obtenerVentasPorMesSql(mockMes.ejecutor, 1);

    expect(porProducto).toEqual(filasProducto);
    expect(porMes).toEqual(filasMes);
    expect(mockProducto.consultaEspia).toHaveBeenCalledWith(
      CONSULTA_VENTAS_POR_PRODUCTO,
      [1],
    );
    expect(mockMes.consultaEspia).toHaveBeenCalledWith(
      CONSULTA_VENTAS_POR_MES,
      [1],
    );

    expect(CONSULTA_VENTAS_POR_PRODUCTO).toContain("WHERE p.cooperativa_id = $1");
    expect(CONSULTA_VENTAS_POR_PRODUCTO).toContain(
      "GROUP BY ip.producto_id, pr.nombre",
    );
    expect(CONSULTA_VENTAS_POR_MES).toContain("WHERE p.cooperativa_id = $1");
    expect(CONSULTA_VENTAS_POR_MES).toContain(
      "TO_CHAR(DATE_TRUNC('month', p.creado_en), 'YYYY-MM')",
    );
  });
});

describe("GET /api/ventas (RF5)", () => {
  it("devuelve 200 con ventas agrupadas por producto y por mes YYYY-MM para la cooperativa autenticada", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const respuesta = await request(app)
      .get("/api/ventas")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      cooperativaId: 1,
      resumen: {
        totalPedidos: 3,
        totalUnidades: 9,
        montoTotal: 35900,
      },
      porProducto: [
        {
          productoId: 10,
          nombre: "Miel de montaña",
          unidadesVendidas: 5,
          montoTotal: 22500,
        },
        {
          productoId: 11,
          nombre: "Quinoa orgánica",
          unidadesVendidas: 3,
          montoTotal: 9600,
        },
        {
          productoId: 12,
          nombre: "Dulce de cayote",
          unidadesVendidas: 1,
          montoTotal: 3800,
        },
      ],
      porMes: [
        {
          mes: "2026-11",
          cantidadPedidos: 1,
          unidadesVendidas: 3,
          montoTotal: 12200,
        },
        {
          mes: "2026-12",
          cantidadPedidos: 2,
          unidadesVendidas: 6,
          montoTotal: 23700,
        },
      ],
    });
  });

  it("conserva el historial de ventas y el nombre de un producto luego de su baja lógica en RF2", async () => {
    const repositorio = crearRepositorioFeriaEnMemoria();
    const app = crearAplicacion(undefined, repositorio);

    const baja = await request(app)
      .delete("/api/productos/12")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1");
    expect(baja.status).toBe(200);

    const ventas = await request(app)
      .get("/api/ventas")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1");

    expect(ventas.status).toBe(200);
    expect(ventas.body.porProducto).toEqual(
      expect.arrayContaining([
        {
          productoId: 12,
          nombre: "Dulce de cayote",
          unidadesVendidas: 1,
          montoTotal: 3800,
        },
      ]),
    );
  });

  it("devuelve 200 con arreglos vacíos y totales en 0 cuando la cooperativa no tiene ventas", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const respuesta = await request(app)
      .get("/api/ventas")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "2");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      cooperativaId: 2,
      resumen: {
        totalPedidos: 0,
        totalUnidades: 0,
        montoTotal: 0,
      },
      porProducto: [],
      porMes: [],
    });
  });

  it("devuelve 401 sin autenticación o sin x-cooperativa-id, y 403 para rol comprador", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const sinAuth = await request(app).get("/api/ventas");
    const sinCooperativaId = await request(app)
      .get("/api/ventas")
      .set("x-usuario-rol", "cooperativa");
    const rolComprador = await request(app)
      .get("/api/ventas")
      .set("x-usuario-rol", "comprador");

    expect(sinAuth.status).toBe(401);
    expect(sinAuth.body).toEqual({ error: "Autenticación requerida" });
    expect(sinCooperativaId.status).toBe(401);
    expect(sinCooperativaId.body).toEqual({ error: "Autenticación requerida" });
    expect(rolComprador.status).toBe(403);
    expect(rolComprador.body).toEqual({
      error: "Solo una cooperativa puede consultar el panel de ventas",
    });
  });
});
