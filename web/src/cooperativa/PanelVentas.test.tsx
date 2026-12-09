import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PanelVentas } from "./PanelVentas.js";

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

describe("PanelVentas (RF5)", () => {
  it("renderiza las tarjetas resumen y las tablas agrupadas por producto y por mes YYYY-MM", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      respuestaJson(200, {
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
            unidadesVendidas: 4,
            montoTotal: 13400,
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
      }),
    );

    render(<PanelVentas sesion={{ rol: "cooperativa", cooperativaId: 1 }} />);

    expect(
      await screen.findByRole("heading", { name: "Ventas por producto" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Ventas por mes" }),
    ).toBeInTheDocument();
    expect(screen.getByText("$35.900")).toBeInTheDocument();
    expect(screen.getByText("Miel de montaña")).toBeInTheDocument();
    expect(screen.getByText("$22.500")).toBeInTheDocument();
    expect(screen.getByText("2026-11")).toBeInTheDocument();
    expect(screen.getByText("2026-12")).toBeInTheDocument();
    expect(screen.getByText("$23.700")).toBeInTheDocument();
  });

  it("muestra un estado vacío explícito y totales en 0 cuando la cooperativa no tiene ventas", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      respuestaJson(200, {
        cooperativaId: 2,
        resumen: {
          totalPedidos: 0,
          totalUnidades: 0,
          montoTotal: 0,
        },
        porProducto: [],
        porMes: [],
      }),
    );

    render(<PanelVentas sesion={{ rol: "cooperativa", cooperativaId: 2 }} />);

    expect(
      await screen.findByText(
        "Todavía no hay ventas registradas para esta cooperativa.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("$0")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Ventas por producto" }),
    ).not.toBeInTheDocument();
  });

  it("muestra una alerta cuando la API responde con error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      respuestaJson(403, {
        error: "Solo una cooperativa puede consultar el panel de ventas",
      }),
    );

    render(<PanelVentas sesion={{ rol: "cooperativa", cooperativaId: 1 }} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Solo una cooperativa puede consultar el panel de ventas",
    );
  });
});
