import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Pedido } from "../types.js";
import { GestionPedidos } from "./GestionPedidos.js";

function respuestaJson(estado: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "Content-Type": "application/json" },
  });
}

const PEDIDO_RECIBIDO: Pedido = {
  id: "ped-003",
  cooperativaId: 1,
  estado: "recibido",
  items: [
    {
      productoId: 11,
      cantidad: 2,
      precioUnitario: 3200,
      subtotal: 6400,
    },
  ],
  total: 6400,
  creadoEn: "2026-12-03T16:45:00.000Z",
  actualizadoEn: "2026-12-03T16:45:00.000Z",
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("GestionPedidos (RF4)", () => {
  it("avanza estrictamente el estado recibido -> preparado -> entregado y oculta acciones al llegar a entregado", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async (entrada, init) => {
        const url = String(entrada);
        if (url.endsWith("/pedidos") && init?.method === "GET") {
          return respuestaJson(200, [PEDIDO_RECIBIDO]);
        }
        if (
          url.endsWith("/pedidos/ped-003/estado") &&
          init?.method === "PATCH"
        ) {
          const cuerpo = JSON.parse(String(init.body)) as { estado: string };
          return respuestaJson(200, {
            ...PEDIDO_RECIBIDO,
            estado: cuerpo.estado,
          });
        }
        return respuestaJson(404, { error: "Pedido no encontrado" });
      },
    );

    render(
      <GestionPedidos sesion={{ rol: "cooperativa", cooperativaId: 1 }} />,
    );

    expect(await screen.findByText("Pedido ped-003")).toBeInTheDocument();

    const botonPreparar = screen.getByRole("button", {
      name: "Marcar como preparado",
    });
    expect(
      screen.queryByRole("button", { name: "Marcar como entregado" }),
    ).not.toBeInTheDocument();

    fireEvent.click(botonPreparar);

    const botonEntregar = await screen.findByRole("button", {
      name: "Marcar como entregado",
    });
    expect(
      screen.queryByRole("button", { name: "Marcar como preparado" }),
    ).not.toBeInTheDocument();

    fireEvent.click(botonEntregar);

    expect(await screen.findByText("Pedido entregado")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Marcar como entregado" }),
    ).not.toBeInTheDocument();

    const llamadasPatch = fetchMock.mock.calls.filter(
      ([, init]) => init?.method === "PATCH",
    );
    expect(llamadasPatch).toHaveLength(2);
    expect(llamadasPatch[0]?.[1]?.headers).toMatchObject({
      "x-usuario-rol": "cooperativa",
      "x-cooperativa-id": "1",
    });
    expect(llamadasPatch[0]?.[1]?.body).toBe(
      JSON.stringify({ estado: "preparado" }),
    );
    expect(llamadasPatch[1]?.[1]?.body).toBe(
      JSON.stringify({ estado: "entregado" }),
    );
  });

  it("consulta los pedidos filtrados por estado al seleccionar un filtro", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => respuestaJson(200, []));

    render(
      <GestionPedidos sesion={{ rol: "cooperativa", cooperativaId: 1 }} />,
    );

    expect(
      await screen.findByText("No hay pedidos para el filtro seleccionado."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Recibido" }));

    expect(
      await screen.findByText("No hay pedidos para el filtro seleccionado."),
    ).toBeInTheDocument();

    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/pedidos?estado=recibido",
      expect.objectContaining({ method: "GET" }),
    );
  });
});
