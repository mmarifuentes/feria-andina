import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearAplicacion } from "../aplicacion.js";
import {
  crearRepositorioFeriaEnMemoria,
  type RepositorioFeria,
} from "../repositorios/feria.repositorio.js";
import type { Pedido } from "../tipos/pedidos.tipos.js";

/**
 * Crea un repositorio en memoria limpio precargado con los datos semilla de Feria Andina
 * (cooperativa 1 "Manos de la Quebrada" y cooperativa 2 "Sabores de los Valles").
 */
function crearRepositorioDePrueba(): RepositorioFeria {
  return crearRepositorioFeriaEnMemoria();
}

describe("POST /api/pedidos (RF3)", () => {
  it("crea el pedido en estado recibido (201) y descuenta el stock en el repositorio real", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .send({
        cooperativaId: 1,
        items: [
          { productoId: 10, cantidad: 2 },
          { productoId: 11, cantidad: 1 },
        ],
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      id: "ped-004",
      cooperativaId: 1,
      estado: "recibido",
      items: [
        {
          productoId: 10,
          cantidad: 2,
          precioUnitario: 4500,
          subtotal: 9000,
        },
        {
          productoId: 11,
          cantidad: 1,
          precioUnitario: 3200,
          subtotal: 3200,
        },
      ],
      total: 12200,
    });
    expect(typeof respuesta.body.creadoEn).toBe("string");
    expect(typeof respuesta.body.actualizadoEn).toBe("string");

    const productoUno = await repositorio.buscarProductoActivoPorId(10);
    const productoDos = await repositorio.buscarProductoActivoPorId(11);
    const pedidoPersistido = await repositorio.buscarPedidoPorId("ped-004");

    expect(productoUno?.stock).toBe(13);
    expect(productoDos?.stock).toBe(27);
    expect(pedidoPersistido?.estado).toBe("recibido");
    expect(pedidoPersistido?.total).toBe(12200);
  });

  it("devuelve 409 con { error } cuando el stock es insuficiente y no descuenta parcialmente otros ítems", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .send({
        cooperativaId: 1,
        items: [
          { productoId: 10, cantidad: 3 },
          { productoId: 12, cantidad: 99 },
        ],
      });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({
      error: "Stock insuficiente para el producto solicitado",
    });

    const productoUno = await repositorio.buscarProductoActivoPorId(10);
    const productoTres = await repositorio.buscarProductoActivoPorId(12);

    expect(productoUno?.stock).toBe(15);
    expect(productoTres?.stock).toBe(12);
  });

  it("devuelve 400 con { error } cuando la lista de ítems está vacía", async () => {
    const app = crearAplicacion(undefined, crearRepositorioDePrueba());

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .send({
        cooperativaId: 1,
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
      const app = crearAplicacion(undefined, crearRepositorioDePrueba());

      const respuesta = await request(app)
        .post("/api/pedidos")
        .set("x-usuario-rol", "comprador")
        .send({
          cooperativaId: 1,
          items: [{ productoId: 10, cantidad: cantidadInvalida }],
        });

      expect(respuesta.status).toBe(400);
      expect(respuesta.body).toEqual({
        error: "La cantidad de cada ítem debe ser un entero mayor o igual a 1",
      });
    },
  );

  it("devuelve 400 si cooperativaId o productoId no son enteros positivos o hay productos duplicados", async () => {
    const app = crearAplicacion(undefined, crearRepositorioDePrueba());

    const coopInvalida = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .send({
        cooperativaId: 0,
        items: [{ productoId: 10, cantidad: 1 }],
      });
    const prodInvalido = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .send({
        cooperativaId: 1,
        items: [{ productoId: -5, cantidad: 1 }],
      });
    const duplicados = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .send({
        cooperativaId: 1,
        items: [
          { productoId: 10, cantidad: 1 },
          { productoId: 10, cantidad: 2 },
        ],
      });

    expect(coopInvalida.status).toBe(400);
    expect(coopInvalida.body).toEqual({
      error: "La cooperativa debe ser un entero positivo",
    });
    expect(prodInvalido.status).toBe(400);
    expect(prodInvalido.body).toEqual({
      error: "Cada ítem debe incluir un productoId entero positivo",
    });
    expect(duplicados.status).toBe(400);
    expect(duplicados.body).toEqual({
      error: "No se permiten productos duplicados en el mismo pedido",
    });
  });

  it("devuelve 400 si algún producto pertenece a otra cooperativa", async () => {
    const app = crearAplicacion(undefined, crearRepositorioDePrueba());

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .send({
        cooperativaId: 1,
        items: [{ productoId: 20, cantidad: 1 }],
      });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "Todos los productos deben pertenecer a la cooperativa del pedido",
    });
  });

  it("devuelve 400 cuando el cuerpo JSON está mal formado", async () => {
    const app = crearAplicacion(undefined, crearRepositorioDePrueba());

    const respuesta = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .set("Content-Type", "application/json")
      .send('{"cooperativaId": 1,');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "Cuerpo de la petición inválido",
    });
  });

  it("devuelve 404 si la cooperativa no existe, el producto no existe o fue dado de baja lógica", async () => {
    const repositorio = crearRepositorioDePrueba();
    await repositorio.eliminarProducto(12, 1);
    const app = crearAplicacion(undefined, repositorio);

    const sinCooperativa = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .send({
        cooperativaId: 999,
        items: [{ productoId: 10, cantidad: 1 }],
      });
    const sinProducto = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .send({
        cooperativaId: 1,
        items: [{ productoId: 999, cantidad: 1 }],
      });
    const productoDadoDeBaja = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "comprador")
      .send({
        cooperativaId: 1,
        items: [{ productoId: 12, cantidad: 1 }],
      });

    expect(sinCooperativa.status).toBe(404);
    expect(sinCooperativa.body).toEqual({ error: "Cooperativa no encontrada" });
    expect(sinProducto.status).toBe(404);
    expect(sinProducto.body).toEqual({ error: "Producto no encontrado" });
    expect(productoDadoDeBaja.status).toBe(404);
    expect(productoDadoDeBaja.body).toEqual({ error: "Producto no encontrado" });
  });

  it("devuelve 401 sin autenticación y 403 cuando una cooperativa intenta crear un pedido de comprador", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const sinAuth = await request(app)
      .post("/api/pedidos")
      .send({
        cooperativaId: 1,
        items: [{ productoId: 10, cantidad: 1 }],
      });
    const rolCooperativa = await request(app)
      .post("/api/pedidos")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({
        cooperativaId: 1,
        items: [{ productoId: 10, cantidad: 1 }],
      });

    expect(sinAuth.status).toBe(401);
    expect(sinAuth.body).toEqual({ error: "Autenticación requerida" });
    expect(rolCooperativa.status).toBe(403);
    expect(rolCooperativa.body).toEqual({
      error: "Solo un comprador puede crear pedidos",
    });

    const productoIntacto = await repositorio.buscarProductoActivoPorId(10);
    expect(productoIntacto?.stock).toBe(15);
  });
});

describe("GET /api/pedidos y PATCH /api/pedidos/:id/estado (RF4)", () => {
  it("lista exclusivamente los pedidos de la cooperativa autenticada y permite filtrar por estado", async () => {
    const app = crearAplicacion(undefined, crearRepositorioDePrueba());

    const todosCoop1 = await request(app)
      .get("/api/pedidos")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1");

    expect(todosCoop1.status).toBe(200);
    const pedidosCoop1 = todosCoop1.body as Pedido[];
    expect(pedidosCoop1).toHaveLength(3);
    expect(pedidosCoop1.every((p) => p.cooperativaId === 1)).toBe(true);
    expect(pedidosCoop1.map((p) => p.estado).sort()).toEqual([
      "entregado",
      "preparado",
      "recibido",
    ]);

    const soloRecibidos = await request(app)
      .get("/api/pedidos?estado=recibido")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1");

    expect(soloRecibidos.status).toBe(200);
    expect(soloRecibidos.body).toHaveLength(1);
    expect(soloRecibidos.body[0].id).toBe("ped-003");

    const todosCoop2 = await request(app)
      .get("/api/pedidos")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "2");

    expect(todosCoop2.status).toBe(200);
    expect(todosCoop2.body).toEqual([]);
  });

  it("permite la secuencia válida recibido -> preparado -> entregado (200)", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const aPreparado = await request(app)
      .patch("/api/pedidos/ped-003/estado")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({ estado: "preparado" });

    expect(aPreparado.status).toBe(200);
    expect(aPreparado.body.estado).toBe("preparado");

    const aEntregado = await request(app)
      .patch("/api/pedidos/ped-003/estado")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({ estado: "entregado" });

    expect(aEntregado.status).toBe(200);
    expect(aEntregado.body.estado).toBe("entregado");

    const persistido = await repositorio.buscarPedidoPorId("ped-003");
    expect(persistido?.estado).toBe("entregado");
  });

  it("devuelve 409 ante saltos inválidos (recibido -> entregado, retroceso o desde entregado) sin modificar el estado", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const saltoDirecto = await request(app)
      .patch("/api/pedidos/ped-003/estado")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({ estado: "entregado" });

    const retroceso = await request(app)
      .patch("/api/pedidos/ped-002/estado")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({ estado: "recibido" });

    const desdeFinal = await request(app)
      .patch("/api/pedidos/ped-001/estado")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({ estado: "preparado" });

    expect(saltoDirecto.status).toBe(409);
    expect(saltoDirecto.body).toEqual({
      error: "Transición de estado no permitida",
    });
    expect(retroceso.status).toBe(409);
    expect(retroceso.body).toEqual({
      error: "Transición de estado no permitida",
    });
    expect(desdeFinal.status).toBe(409);
    expect(desdeFinal.body).toEqual({
      error: "Transición de estado no permitida",
    });

    expect((await repositorio.buscarPedidoPorId("ped-003"))?.estado).toBe(
      "recibido",
    );
    expect((await repositorio.buscarPedidoPorId("ped-002"))?.estado).toBe(
      "preparado",
    );
    expect((await repositorio.buscarPedidoPorId("ped-001"))?.estado).toBe(
      "entregado",
    );
  });

  it("devuelve 404 cuando la cooperativa 2 intenta cambiar el estado de un pedido de la cooperativa 1", async () => {
    const repositorio = crearRepositorioDePrueba();
    const app = crearAplicacion(undefined, repositorio);

    const respuesta = await request(app)
      .patch("/api/pedidos/ped-003/estado")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "2")
      .send({ estado: "preparado" });

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: "Pedido no encontrado" });

    const pedidoIntacto = await repositorio.buscarPedidoPorId("ped-003");
    expect(pedidoIntacto?.estado).toBe("recibido");
  });

  it("devuelve 400 con estado inválido, 401 sin autenticación y 403 para rol comprador", async () => {
    const app = crearAplicacion(undefined, crearRepositorioDePrueba());

    const filtroInvalido = await request(app)
      .get("/api/pedidos?estado=cancelado")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1");

    const estadoInvalido = await request(app)
      .patch("/api/pedidos/ped-003/estado")
      .set("x-usuario-rol", "cooperativa")
      .set("x-cooperativa-id", "1")
      .send({ estado: "pendiente" });

    const sinAuth = await request(app)
      .patch("/api/pedidos/ped-003/estado")
      .send({ estado: "preparado" });

    const compradorListar = await request(app)
      .get("/api/pedidos")
      .set("x-usuario-rol", "comprador");

    const compradorCambiar = await request(app)
      .patch("/api/pedidos/ped-003/estado")
      .set("x-usuario-rol", "comprador")
      .send({ estado: "preparado" });

    expect(filtroInvalido.status).toBe(400);
    expect(filtroInvalido.body).toEqual({ error: "Estado de pedido inválido" });
    expect(estadoInvalido.status).toBe(400);
    expect(estadoInvalido.body).toEqual({ error: "Estado de pedido inválido" });
    expect(sinAuth.status).toBe(401);
    expect(sinAuth.body).toEqual({ error: "Autenticación requerida" });
    expect(compradorListar.status).toBe(403);
    expect(compradorCambiar.status).toBe(403);
  });
});
