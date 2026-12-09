import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearAplicacion } from "../aplicacion.js";
import { crearRepositorioFeriaEnMemoria } from "../repositorios/feria.repositorio.js";

describe("POST /api/auth/login (RF1)", () => {
  it("devuelve 200 con perfil de cooperativa (cooperativaId: 1) sin exponer la clave", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const respuesta = await request(app).post("/api/auth/login").send({
      email: "coop1@feriaandina.ar",
      clave: "feria2026",
    });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      usuario: {
        id: "usr-001",
        nombre: "Manos de la Quebrada",
        email: "coop1@feriaandina.ar",
        rol: "cooperativa",
        cooperativaId: 1,
      },
    });
    expect("clave" in respuesta.body.usuario).toBe(false);
  });

  it("devuelve 200 con perfil de comprador (cooperativaId: null) normalizando espacios y mayúsculas", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const respuesta = await request(app).post("/api/auth/login").send({
      email: "  COMPRADOR@FeriaAndina.ar ",
      clave: "feria2026",
    });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      usuario: {
        id: "usr-003",
        nombre: "Ana Compradora",
        email: "comprador@feriaandina.ar",
        rol: "comprador",
        cooperativaId: null,
      },
    });
  });

  it("devuelve 400 con { error } cuando faltan email o clave o están vacíos", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const sinEmail = await request(app)
      .post("/api/auth/login")
      .send({ clave: "clave-demo-coop1" });
    const sinClave = await request(app)
      .post("/api/auth/login")
      .send({ email: "coop1@feriaandina.ar", clave: "   " });

    expect(sinEmail.status).toBe(400);
    expect(sinEmail.body).toEqual({
      error: "El email y la clave son obligatorios",
    });
    expect(sinClave.status).toBe(400);
    expect(sinClave.body).toEqual({
      error: "El email y la clave son obligatorios",
    });
  });

  it("devuelve 400 con { error } cuando el JSON del cuerpo está mal formado", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const respuesta = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": "coop1@feriaandina.ar"');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "Cuerpo de la petición inválido",
    });
  });

  it("devuelve 401 con { error } cuando el usuario no existe o la clave es incorrecta", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const claveIncorrecta = await request(app).post("/api/auth/login").send({
      email: "coop1@feriaandina.ar",
      clave: "clave-equivocada",
    });
    const emailInexistente = await request(app).post("/api/auth/login").send({
      email: "nadie@feriaandina.ar",
      clave: "clave-demo-coop1",
    });

    expect(claveIncorrecta.status).toBe(401);
    expect(claveIncorrecta.body).toEqual({ error: "Credenciales inválidas" });
    expect(emailInexistente.status).toBe(401);
    expect(emailInexistente.body).toEqual({ error: "Credenciales inválidas" });
  });

  it("habilita CORS local para http://localhost:5173 en peticiones preflight OPTIONS", async () => {
    const app = crearAplicacion(undefined, crearRepositorioFeriaEnMemoria());

    const respuesta = await request(app)
      .options("/api/auth/login")
      .set("Origin", "http://localhost:5173");

    expect(respuesta.status).toBe(204);
    expect(respuesta.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );
    expect(respuesta.headers["access-control-allow-headers"]).toContain(
      "x-usuario-rol",
    );
    expect(respuesta.headers["access-control-allow-headers"]).toContain(
      "x-cooperativa-id",
    );
  });
});
