import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearAplicacion } from "../aplicacion.js";
import {
  crearRepositorioPedidosEnMemoria,
  type RepositorioPedidos,
} from "../repositorios/pedidos.repositorio.js";
import type { Cooperativa, Producto } from "../tipos/pedidos.tipos.js";

/**
 * Crea un repositorio de prueba real en memoria con datos iniciales aislados por test.
 */
function crearRepositorioDePrueba(): RepositorioPedidos {
  const cooperativas: Cooperativa[] = [
    {
      id: "coop-001",
      nombre: "Cooperativa Valle Calchaquí",
      creadaEn: "2026-11-01T10:00:00.000Z",
    },
    {
      id: "coop-002",
      nombre: "Cooperativa Quebrada Alta",
      creadaEn: "2026-11-02T10:00:00.000Z",
    },
  ];

  const productos: Producto[] = [
    {
      id: "prod-001",
      cooperativaId: "coop-001",
      nombre: "Miel de montaña",
      precioUnitario: 1500,
      stockDisponible: 10,
    },
    {
      id: "prod-002",
      cooperativaId: "coop-001",
      nombre: "Quinoa orgánica",
      precioUnitario: 2200,
      stockDisponible: 5,
    },
    {
      id: "prod-003",
      cooperativaId: "coop-002",
      nombre: "Queso de cabra",
      precioUnitario: 3400,
      stockDisponible: 8,
    },
  ];

  return crearRepositorioPedidosEnMemoria({ cooperativas, productos });
}

describe("POST /api/pedidos", () => {
  it("crea el pedido, devuelve 201 y descuenta el stock en el repositorio real", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-001")
      .send({
        cooperativaId: "coop-001",
        items: [
          { productoId: "prod-001", cantidad: 2 },
          { productoId: "prod-002", cantidad: 1 },
        ],
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      id: "ped-001",
      cooperativaId: "coop-001",
      estado: "pendiente",
      items: [
        {
          productoId: "prod-001",
          cantidad: 2,
          precioUnitario: 1500,
          subtotal: 3000,
        },
        {
          productoId: "prod-002",
          cantidad: 1,
          precioUnitario: 2200,
          subtotal: 2200,
        },
      ],
      total: 5200,
    });
    expect(typeof respuesta.body.creadoEn).toBe("string");
    expect(typeof respuesta.body.actualizadoEn).toBe("string");

    const productoUno = await repositorio.buscarProductoPorId("prod-001");
    const productoDos = await repositorio.buscarProductoPorId("prod-002");
    const pedidoPersistido = await repositorio.buscarPedidoPorId("ped-001");

    expect(productoUno?.stockDisponible).toBe(8);
    expect(productoDos?.stockDisponible).toBe(4);
    expect(pedidoPersistido?.total).toBe(5200);
  });

  it("devuelve 400 con { error } cuando la lista de ítems está vacía", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-001")
      .send({
        cooperativaId: "coop-001",
        items: [],
      });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "El pedido debe incluir al menos un ítem",
    });
  });

  it.each([0, -2, 1.5])(
    "devuelve 400 con { error } cuando algún ítem tiene cantidad inválida (%s)",
    async (cantidadInvalida) => {
      const repositorio = crearRepositorioDePrueba();
      const app = crearAplicacion(undefined, repositorio);

      const respuesta = await request(app)
        .post("/api/pedidos")
        .set("x-cooperativa-id", "coop-001")
        .send({
          cooperativaId: "coop-001",
          items: [{ productoId: "prod-001", cantidad: cantidadInvalida }],
        });

      expect(respuesta.status).toBe(400);
      expect(respuesta.body).toEqual({
        error: "La cantidad de cada ítem debe ser un entero mayor o igual a 1",
      });
    },
  );

  it("devuelve 400 con { error } si falta cooperativaId, productoId o hay productos duplicados", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const sinCooperativa = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-001")
      .send({
        cooperativaId: "   ",
        items: [{ productoId: "prod-001", cantidad: 1 }],
      });
    const sinProductoId = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-001")
      .send({
        cooperativaId: "coop-001",
        items: [{ productoId: "", cantidad: 1 }],
      });
    const duplicados = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-001")
      .send({
        cooperativaId: "coop-001",
        items: [
          { productoId: "prod-001", cantidad: 1 },
          { productoId: "prod-001", cantidad: 2 },
        ],
      });

    expect(sinCooperativa.status).toBe(400);
    expect(sinCooperativa.body).toEqual({
      error: "La cooperativa es obligatoria",
    });
    expect(sinProductoId.status).toBe(400);
    expect(sinProductoId.body).toEqual({
      error: "Cada ítem debe incluir un productoId válido",
    });
    expect(duplicados.status).toBe(400);
    expect(duplicados.body).toEqual({
      error: "No se permiten productos duplicados en el mismo pedido",
    });
  });

  it("devuelve 400 con { error } si algún producto pertenece a otra cooperativa", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-001")
      .send({
        cooperativaId: "coop-001",
        items: [{ productoId: "prod-003", cantidad: 1 }],
      });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "Todos los productos deben pertenecer a la cooperativa del pedido",
    });
  });

  it("devuelve 400 con { error } cuando el cuerpo JSON está mal formado", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-001")
      .set("Content-Type", "application/json")
      .send('{"cooperativaId": "coop-001",');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "Cuerpo de la petición inválido",
    });
  });

  it("devuelve 404 con { error } si la cooperativa o algún producto no existe", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const sinCooperativa = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-inexistente")
      .send({
        cooperativaId: "coop-inexistente",
        items: [{ productoId: "prod-001", cantidad: 1 }],
      });
    const sinProducto = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-001")
      .send({
        cooperativaId: "coop-001",
        items: [{ productoId: "prod-inexistente", cantidad: 1 }],
      });

    expect(sinCooperativa.status).toBe(404);
    expect(sinCooperativa.body).toEqual({
      error: "Cooperativa no encontrada",
    });
    expect(sinProducto.status).toBe(404);
    expect(sinProducto.body).toEqual({
      error: "Producto no encontrado",
    });
  });

  it("devuelve 409 con { error } cuando el stock es insuficiente y no descuenta parcialmente otros ítems", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-001")
      .send({
        cooperativaId: "coop-001",
        items: [
          { productoId: "prod-001", cantidad: 3 },
          { productoId: "prod-002", cantidad: 6 },
        ],
      });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({
      error: "Stock insuficiente para el producto solicitado",
    });

    const productoUno = await repositorio.buscarProductoPorId("prod-001");
    const productoDos = await repositorio.buscarProductoPorId("prod-002");

    expect(productoUno?.stockDisponible).toBe(10);
    expect(productoDos?.stockDisponible).toBe(5);
  });
});

describe("Seguridad · A01:2025 Broken Access Control", () => {
  it("devuelve 401 con { error } si se envía POST /api/pedidos sin cabecera x-cooperativa-id", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const respuesta = await request(app)
      .post("/api/pedidos")
      .send({
        cooperativaId: "coop-001",
        items: [{ productoId: "prod-001", cantidad: 2 }],
      });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual({
      error: "Autenticación requerida",
    });

    const productoUno = await repositorio.buscarProductoPorId("prod-001");
    expect(productoUno?.stockDisponible).toBe(10);
  });

  it("devuelve 404 sin descontar stock si un usuario de coop-002 intenta crear un pedido para coop-001", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-cooperativa-id", "coop-002")
      .send({
        cooperativaId: "coop-001",
        items: [{ productoId: "prod-001", cantidad: 2 }],
      });

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({
      error: "Cooperativa no encontrada",
    });

    const productoUno = await repositorio.buscarProductoPorId("prod-001");
    expect(productoUno?.stockDisponible).toBe(10);
  });
});
