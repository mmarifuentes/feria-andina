import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { crearAplicacion } from "../aplicacion.js";
import {
  CONSULTA_PRODUCTOS_POR_COOPERATIVA,
  LIMITE_PRODUCTOS_POR_PAGINA,
  type EjecutorConsulta,
  type ProductoListado,
} from "./productos.servicio.js";

/**
 * Crea un ejecutor de consultas mockeado con tipado estricto para aislar los tests de PostgreSQL.
 */
function crearEjecutorMock(
  implementacion: EjecutorConsulta["query"],
): {
  readonly ejecutor: EjecutorConsulta;
  readonly consultaEspia: ReturnType<typeof vi.fn<EjecutorConsulta["query"]>>;
} {
  const consultaEspia = vi.fn<EjecutorConsulta["query"]>(implementacion);
  return {
    ejecutor: { query: consultaEspia },
    consultaEspia,
  };
}

describe("GET /api/productos", () => {
  it("devuelve 200 con la lista de productos y ejecuta la consulta SQL parametrizada", async () => {
    const productosMock: ProductoListado[] = [
      {
        id: 10,
        nombre: "Miel de montaña",
        precio: 4500,
        stock: 15,
        categoria: "Almacén",
      },
      {
        id: 11,
        nombre: "Quinoa orgánica",
        precio: 3200,
        stock: 28,
        categoria: "Granos",
      },
    ];

    const { ejecutor, consultaEspia } = crearEjecutorMock(async () => ({
      rows: productosMock,
    }));
    const app = crearAplicacion(ejecutor);

    const respuesta = await request(app).get("/api/productos?cooperativaId=3");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual(productosMock);
    expect(consultaEspia).toHaveBeenCalledTimes(1);
    expect(consultaEspia).toHaveBeenCalledWith(
      CONSULTA_PRODUCTOS_POR_COOPERATIVA,
      [3, LIMITE_PRODUCTOS_POR_PAGINA, 0],
    );

    const sqlEjecutado = consultaEspia.mock.calls[0]?.[0];
    expect(sqlEjecutado).toContain("WHERE cooperativa_id = $1");
    expect(sqlEjecutado).toContain("ORDER BY nombre ASC");
    expect(sqlEjecutado).toContain("LIMIT $2 OFFSET $3");
  });

  it("calcula el desplazamiento correcto cuando se solicita una página específica", async () => {
    const { ejecutor, consultaEspia } = crearEjecutorMock(async () => ({
      rows: [],
    }));
    const app = crearAplicacion(ejecutor);

    const respuesta = await request(app).get(
      "/api/productos?cooperativaId=7&pagina=3",
    );

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([]);
    expect(consultaEspia).toHaveBeenCalledTimes(1);
    expect(consultaEspia).toHaveBeenCalledWith(
      CONSULTA_PRODUCTOS_POR_COOPERATIVA,
      [7, LIMITE_PRODUCTOS_POR_PAGINA, 40],
    );
  });

  it("devuelve 400 si falta el parámetro cooperativaId", async () => {
    const { ejecutor, consultaEspia } = crearEjecutorMock(async () => ({
      rows: [],
    }));
    const app = crearAplicacion(ejecutor);

    const respuesta = await request(app).get("/api/productos");

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "El parámetro cooperativaId es obligatorio",
    });
    expect(consultaEspia).not.toHaveBeenCalled();
  });

  it("devuelve 400 si cooperativaId no es un entero positivo (cooperativaId=abc)", async () => {
    const { ejecutor, consultaEspia } = crearEjecutorMock(async () => ({
      rows: [],
    }));
    const app = crearAplicacion(ejecutor);

    const respuesta = await request(app).get("/api/productos?cooperativaId=abc");

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "El parámetro cooperativaId debe ser un entero positivo",
    });
    expect(consultaEspia).not.toHaveBeenCalled();
  });

  it("devuelve 400 si pagina es menor que 1 (pagina=0)", async () => {
    const { ejecutor, consultaEspia } = crearEjecutorMock(async () => ({
      rows: [],
    }));
    const app = crearAplicacion(ejecutor);

    const respuesta = await request(app).get(
      "/api/productos?cooperativaId=3&pagina=0",
    );

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "El parámetro pagina debe ser un entero mayor o igual a 1",
    });
    expect(consultaEspia).not.toHaveBeenCalled();
  });

  it("devuelve 500 sin exponer detalles técnicos cuando falla PostgreSQL", async () => {
    const { ejecutor } = crearEjecutorMock(async () => {
      throw new Error('PG_ERR: relation "productos" does not exist');
    });
    const app = crearAplicacion(ejecutor);

    const respuesta = await request(app).get("/api/productos?cooperativaId=3");

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({
      error: "Error interno del servidor",
    });
    expect(JSON.stringify(respuesta.body)).not.toContain("PG_ERR");
    expect(JSON.stringify(respuesta.body)).not.toContain("relation");
  });
});
