import type { QueryResultRow } from "pg";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { crearAplicacion } from "../aplicacion.js";
import { crearRepositorioFeriaEnMemoria } from "../repositorios/feria.repositorio.js";
import type { Producto } from "../tipos/dominio.tipos.js";
import {
  CONSULTA_ACTUALIZAR_PRODUCTO,
  CONSULTA_CREAR_PRODUCTO,
  CONSULTA_ELIMINAR_PRODUCTO,
  CONSULTA_PRODUCTOS_POR_COOPERATIVA,
  LIMITE_PRODUCTOS_POR_PAGINA,
  actualizarProductoSql,
  crearProductoSql,
  eliminarProductoSql,
  type EjecutorConsulta,
  type FilaIdProducto,
  type ProductoListado,
} from "./productos.servicio.js";

/**
 * Crea un ejecutor de consultas mockeado con tipado estricto para aislar los tests de PostgreSQL.
 */
function crearEjecutorMock<TFila extends QueryResultRow = ProductoListado>(
  implementacion: EjecutorConsulta<TFila>["query"],
): {
  readonly ejecutor: EjecutorConsulta<TFila>;
  readonly consultaEspia: ReturnType<
    typeof vi.fn<EjecutorConsulta<TFila>["query"]>
  >;
} {
  const consultaEspia = vi.fn<EjecutorConsulta<TFila>["query"]>(implementacion);
  return {
    ejecutor: { query: consultaEspia },
    consultaEspia,
  };
}

describe("GET /api/productos (consulta SQL parametrizada)", () => {
  it("devuelve 200 con la lista de productos y ejecuta la consulta SQL parametrizada", async () => {
    const productosMock: ProductoListado[] = [
      {
        id: 10,
        cooperativaId: 1,
        nombre: "Miel de montaña",
        precio: 4500,
        stock: 15,
        categoria: "Almacén",
      },
      {
        id: 11,
        cooperativaId: 1,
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

    const respuesta = await request(app).get("/api/productos?cooperativaId=1");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual(productosMock);
    expect(consultaEspia).toHaveBeenCalledTimes(1);
    expect(consultaEspia).toHaveBeenCalledWith(
      CONSULTA_PRODUCTOS_POR_COOPERATIVA,
      [1, LIMITE_PRODUCTOS_POR_PAGINA, 0],
    );

    const sqlEjecutado = consultaEspia.mock.calls[0]?.[0];
    expect(sqlEjecutado).toContain("WHERE cooperativa_id = $1 AND activo = TRUE");
    expect(sqlEjecutado).toContain("ORDER BY nombre ASC");
    expect(sqlEjecutado).toContain("LIMIT $2 OFFSET $3");
  });

  it("calcula el desplazamiento correcto cuando se solicita una página específica", async () => {
    const { ejecutor, consultaEspia } = crearEjecutorMock(async () => ({
      rows: [],
    }));
    const app = crearAplicacion(ejecutor);

    const respuesta = await request(app).get(
      "/api/productos?cooperativaId=2&pagina=3",
    );

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([]);
    expect(consultaEspia).toHaveBeenCalledTimes(1);
    expect(consultaEspia).toHaveBeenCalledWith(
      CONSULTA_PRODUCTOS_POR_COOPERATIVA,
      [2, LIMITE_PRODUCTOS_POR_PAGINA, 40],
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
      "/api/productos?cooperativaId=1&pagina=0",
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

    const respuesta = await request(app).get("/api/productos?cooperativaId=1");

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({
      error: "Error interno del servidor",
    });
    expect(JSON.stringify(respuesta.body)).not.toContain("PG_ERR");
    expect(JSON.stringify(respuesta.body)).not.toContain("relation");
  });
});

describe("Servicios SQL parametrizados de ABM de productos", () => {
  it("ejecuta CONSULTA_CREAR_PRODUCTO, CONSULTA_ACTUALIZAR_PRODUCTO y CONSULTA_ELIMINAR_PRODUCTO con parámetros posicionales", async () => {
    const productoSql: Producto & QueryResultRow = {
      id: 30,
      cooperativaId: 1,
      nombre: "Harina de algarroba",
      precio: 2900,
      stock: 18,
      categoria: "Harinas",
    };

    const mockCrear = crearEjecutorMock<Producto & QueryResultRow>(async () => ({
      rows: [productoSql],
    }));
    const creado = await crearProductoSql(mockCrear.ejecutor, 1, {
      nombre: "Harina de algarroba",
      precio: 2900,
      stock: 18,
      categoria: "Harinas",
    });
    expect(creado).toEqual(productoSql);
    expect(mockCrear.consultaEspia).toHaveBeenCalledWith(
      CONSULTA_CREAR_PRODUCTO,
      [1, "Harina de algarroba", 2900, 18, "Harinas"],
    );

    const mockActualizar = crearEjecutorMock<Producto & QueryResultRow>(
      async () => ({
        rows: [{ ...productoSql, stock: 22 }],
      }),
    );
    const actualizado = await actualizarProductoSql(
      mockActualizar.ejecutor,
      30,
      1,
      {
        nombre: "Harina de algarroba",
        precio: 2900,
        stock: 22,
        categoria: "Harinas",
      },
    );
    expect(actualizado.stock).toBe(22);
    expect(mockActualizar.consultaEspia).toHaveBeenCalledWith(
      CONSULTA_ACTUALIZAR_PRODUCTO,
      ["Harina de algarroba", 2900, 22, "Harinas", 30, 1],
    );

    const mockEliminar = crearEjecutorMock<FilaIdProducto>(async () => ({
      rows: [{ id: 30 }],
    }));
    const eliminado = await eliminarProductoSql(mockEliminar.ejecutor, 30, 1);
    expect(eliminado).toEqual({
      mensaje: "Producto eliminado correctamente",
      id: 30,
    });
    expect(mockEliminar.consultaEspia).toHaveBeenCalledWith(
      CONSULTA_ELIMINAR_PRODUCTO,
      [30, 1],
    );
  });
});

describe("ABM de productos con stock en repositorio compartido (RF2)", () => {
  it("crea un producto con POST /api/productos (201) y lo devuelve en GET /api/productos", async () => {
    const repositorio = crearRepositorioFeriaEnMemoria();
    const app = crearAplicacion(undefined, repositorio);

    const creacion = await request(app)
      .post("/api/productos")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({
        nombre: "Aceite de oliva andino",
        precio: 6200,
        stock: 14,
        categoria: "Almacén",
      });

    expect(creacion.status).toBe(201);
    expect(creacion.body).toMatchObject({
      cooperativaId: 1,
      nombre: "Aceite de oliva andino",
      precio: 6200,
      stock: 14,
      categoria: "Almacén",
    });

    const listado = await request(app).get("/api/productos?cooperativaId=1");
    expect(listado.status).toBe(200);
    expect(listado.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: creacion.body.id,
          nombre: "Aceite de oliva andino",
          stock: 14,
        }),
      ]),
    );
  });

  it("devuelve 400 al intentar crear un producto con stock negativo o precio inválido", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const stockNegativo = await request(app)
      .post("/api/productos")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({
        nombre: "Miel pura",
        precio: 3000,
        stock: -3,
        categoria: "Almacén",
      });

    const precioCero = await request(app)
      .post("/api/productos")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({
        nombre: "Miel pura",
        precio: 0,
        stock: 5,
        categoria: "Almacén",
      });

    expect(stockNegativo.status).toBe(400);
    expect(stockNegativo.body).toEqual({
      error: "El stock debe ser un entero mayor o igual a 0",
    });
    expect(precioCero.status).toBe(400);
    expect(precioCero.body).toEqual({
      error: "El precio debe ser un número mayor a 0",
    });
  });

  it("modifica un producto propio con PUT /api/productos/:id (200) y refleja los cambios en GET", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const modificacion = await request(app)
      .put("/api/productos/10")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({
        nombre: "Miel de montaña orgánica",
        precio: 4900,
        stock: 25,
        categoria: "Almacén",
      });

    expect(modificacion.status).toBe(200);
    expect(modificacion.body).toEqual({
      id: 10,
      cooperativaId: 1,
      nombre: "Miel de montaña orgánica",
      precio: 4900,
      stock: 25,
      categoria: "Almacén",
    });

    const listado = await request(app).get("/api/productos?cooperativaId=1");
    expect(listado.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 10,
          nombre: "Miel de montaña orgánica",
          precio: 4900,
          stock: 25,
        }),
      ]),
    );
  });

  it("da de baja lógica un producto propio con DELETE /api/productos/:id (200) y lo oculta de GET /api/productos", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const baja = await request(app)
      .delete("/api/productos/12")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1");

    expect(baja.status).toBe(200);
    expect(baja.body).toEqual({
      mensaje: "Producto eliminado correctamente",
      id: 12,
    });

    const listado = await request(app).get("/api/productos?cooperativaId=1");
    expect(listado.status).toBe(200);
    const idsActivos = (listado.body as Producto[]).map((p) => p.id);
    expect(idsActivos).not.toContain(12);

    const segundaBaja = await request(app)
      .delete("/api/productos/12")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1");
    expect(segundaBaja.status).toBe(404);
    expect(segundaBaja.body).toEqual({ error: "Producto no encontrado" });
  });

  it("devuelve 403 cuando un comprador intenta crear, modificar o eliminar productos y 401 sin autenticación", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const sinAuth = await request(app).post("/api/productos").send({
      nombre: "Producto sin auth",
      precio: 1000,
      stock: 5,
      categoria: "Otros",
    });
    const compradorCrear = await request(app)
      .post("/api/productos")
      .set("x-usuario-rol", "comprador")
      .send({
        nombre: "Producto no autorizado",
        precio: 1000,
        stock: 5,
        categoria: "Otros",
      });
    const compradorEditar = await request(app)
      .put("/api/productos/10")
      .set("x-usuario-rol", "comprador")
      .send({
        nombre: "Intento edición",
        precio: 1000,
        stock: 5,
        categoria: "Otros",
      });
    const compradorEliminar = await request(app)
      .delete("/api/productos/10")
      .set("x-usuario-rol", "comprador");

    expect(sinAuth.status).toBe(401);
    expect(sinAuth.body).toEqual({ error: "Autenticación requerida" });
    expect(compradorCrear.status).toBe(403);
    expect(compradorCrear.body).toEqual({
      error: "Solo una cooperativa puede gestionar productos",
    });
    expect(compradorEditar.status).toBe(403);
    expect(compradorEliminar.status).toBe(403);
  });

  it("devuelve 404 cruzado cuando la cooperativa 2 intenta modificar o eliminar un producto de la cooperativa 1", async () => {
    const repositorio = crearRepositorioFeriaEnMemoria();
    const app = crearAplicacion(undefined, repositorio);

    const editarAjeno = await request(app)
      .put("/api/productos/10")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "2")
      .send({
        nombre: "Intento cruzado",
        precio: 9999,
        stock: 0,
        categoria: "Almacén",
      });
    const eliminarAjeno = await request(app)
      .delete("/api/productos/10")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "2");

    expect(editarAjeno.status).toBe(404);
    expect(editarAjeno.body).toEqual({ error: "Producto no encontrado" });
    expect(eliminarAjeno.status).toBe(404);
    expect(eliminarAjeno.body).toEqual({ error: "Producto no encontrado" });

    const productoIntacto = await repositorio.buscarProductoActivoPorId(10);
    expect(productoIntacto?.nombre).toBe("Miel de montaña");
    expect(productoIntacto?.stock).toBe(15);
  });
});
