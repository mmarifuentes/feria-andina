import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.js";
import { crearStore } from "../store.js";

function respuestaJson(estado: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("PantallaAcceso y navegación por rol (RF1)", () => {
  it("autentica como cooperativa con acceso rápido, muestra sus 3 pestañas, oculta el carrito y permite cerrar sesión", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async (entrada) => {
        const url = String(entrada);
        if (url.endsWith("/auth/login")) {
          return respuestaJson(200, {
            usuario: {
              id: "usr-001",
              nombre: "Manos de la Quebrada",
              email: "coop1@feriaandina.ar",
              rol: "cooperativa",
              cooperativaId: 1,
            },
          });
        }
        return respuestaJson(200, []);
      },
    );

    const store = crearStore();
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /Entrar como Cooperativa «Manos de la Quebrada»/i,
      }),
    );

    expect(
      await screen.findByRole("tab", { name: "Mis Productos" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Pedidos" })).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Panel de Ventas" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Tu pedido")).not.toBeInTheDocument();
    expect(store.getState().auth.usuario?.rol).toBe("cooperativa");
    expect(store.getState().auth.usuario?.cooperativaId).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));
    expect(
      screen.getByRole("heading", { name: "Ingreso a la plataforma" }),
    ).toBeInTheDocument();
    expect(store.getState().auth.usuario).toBeNull();
    expect(fetchMock).toHaveBeenCalled();
  });

  it("autentica como comprador, muestra catálogo y carrito y oculta las pestañas de cooperativa", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (entrada) => {
      const url = String(entrada);
      if (url.endsWith("/auth/login")) {
        return respuestaJson(200, {
          usuario: {
            id: "usr-003",
            nombre: "Ana Compradora",
            email: "comprador@feriaandina.ar",
            rol: "comprador",
            cooperativaId: null,
          },
        });
      }
      return respuestaJson(200, [
        {
          id: 10,
          cooperativaId: 1,
          nombre: "Miel de montaña",
          precio: 4500,
          stock: 15,
          categoria: "Almacén",
        },
      ]);
    });

    const store = crearStore();
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Entrar como Comprador/i }),
    );

    expect(await screen.findByText("Tu pedido")).toBeInTheDocument();
    expect(await screen.findByText("Miel de montaña")).toBeInTheDocument();
    expect(
      screen.queryByRole("tab", { name: "Mis Productos" }),
    ).not.toBeInTheDocument();
    expect(store.getState().auth.usuario?.rol).toBe("comprador");
  });

  it("muestra una alerta cuando la API responde 401 por credenciales inválidas", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      respuestaJson(401, { error: "Credenciales inválidas" }),
    );

    const store = crearStore();
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "nadie@feriaandina.ar" },
    });
    fireEvent.change(screen.getByLabelText("Clave"), {
      target: { value: "incorrecta" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Credenciales inválidas",
    );
    expect(store.getState().auth.usuario).toBeNull();
  });
});
