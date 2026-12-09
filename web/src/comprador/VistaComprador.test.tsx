import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";
import { crearStore } from "../store.js";
import type { Producto } from "../types.js";
import { VistaComprador } from "./VistaComprador.js";

function respuestaJson(estado: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "Content-Type": "application/json" },
  });
}

const PRODUCTOS_PRUEBA: readonly Producto[] = [
  {
    id: 10,
    cooperativaId: 1,
    nombre: "Miel de montaña",
    precio: 1000,
    stock: 15,
    categoria: "Almacén",
  },
  {
    id: 11,
    cooperativaId: 1,
    nombre: "Quinoa orgánica",
    precio: 3200,
    stock: 0,
    categoria: "Granos",
  },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("VistaComprador (RF2 + RF3)", () => {
  it("aplica el descuento mayorista del 10 % desde 10 unidades y muestra Sin stock cuando stock es 0", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      respuestaJson(200, PRODUCTOS_PRUEBA),
    );

    const store = crearStore();
    render(
      <Provider store={store}>
        <VistaComprador sesion={{ rol: "comprador", cooperativaId: null }} />
      </Provider>,
    );

    expect(await screen.findByText("Miel de montaña")).toBeInTheDocument();
    expect(screen.getByText("Sin stock")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Agregar al pedido" }));
    fireEvent.change(
      screen.getByLabelText("Cantidad de Miel de montaña"),
      { target: { value: "10" } },
    );

    expect(screen.getByText("10 % descuento mayorista")).toBeInTheDocument();
    expect(screen.getByText("Total estimado").nextSibling).toHaveTextContent(
      "$9.000",
    );
  });

  it("muestra alerta clara ante error 409 por stock insuficiente sin vaciar el carrito", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (entrada, init) => {
      const url = String(entrada);
      if (url.includes("/productos")) {
        return respuestaJson(200, PRODUCTOS_PRUEBA);
      }
      if (url.endsWith("/pedidos") && init?.method === "POST") {
        return respuestaJson(409, {
          error: "Stock insuficiente para el producto solicitado",
        });
      }
      return respuestaJson(404, { error: "No encontrado" });
    });

    const store = crearStore();
    render(
      <Provider store={store}>
        <VistaComprador sesion={{ rol: "comprador", cooperativaId: null }} />
      </Provider>,
    );

    expect(await screen.findByText("Miel de montaña")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Agregar al pedido" }));
    fireEvent.change(
      screen.getByLabelText("Cantidad de Miel de montaña"),
      { target: { value: "20" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Confirmar pedido" }));

    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(
      /Stock insuficiente \(409\): Stock insuficiente para el producto solicitado/i,
    );
    expect(
      screen.getByLabelText("Cantidad de Miel de montaña"),
    ).toHaveValue(20);
  });

  it("confirma el pedido enviando cabecera x-usuario-rol, vacía el carrito y muestra el estado recibido", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async (entrada, init) => {
        const url = String(entrada);
        if (url.includes("/productos")) {
          return respuestaJson(200, PRODUCTOS_PRUEBA);
        }
        if (url.endsWith("/pedidos") && init?.method === "POST") {
          return respuestaJson(201, {
            id: "ped-004",
            cooperativaId: 1,
            estado: "recibido",
            items: [
              {
                productoId: 10,
                cantidad: 2,
                precioUnitario: 1000,
                subtotal: 2000,
              },
            ],
            total: 2000,
            creadoEn: "2026-12-04T12:00:00.000Z",
            actualizadoEn: "2026-12-04T12:00:00.000Z",
          });
        }
        return respuestaJson(404, { error: "No encontrado" });
      },
    );

    const store = crearStore();
    render(
      <Provider store={store}>
        <VistaComprador sesion={{ rol: "comprador", cooperativaId: null }} />
      </Provider>,
    );

    expect(await screen.findByText("Miel de montaña")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Agregar al pedido" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar pedido" }));

    const confirmacion = await screen.findByRole("status");
    expect(confirmacion).toHaveTextContent(
      /Pedido ped-004 confirmado en estado "recibido"/i,
    );
    expect(
      screen.queryByRole("button", { name: "Confirmar pedido" }),
    ).not.toBeInTheDocument();

    const llamadaPedido = fetchMock.mock.calls.find(([url, init]) =>
      String(url).endsWith("/pedidos") && init?.method === "POST",
    );
    expect(llamadaPedido?.[1]?.headers).toMatchObject({
      "x-usuario-rol": "comprador",
    });
  });
});
