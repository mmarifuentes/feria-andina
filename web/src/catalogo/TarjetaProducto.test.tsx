import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Producto } from "../types.js";
import {
  TarjetaProducto,
  formatearPrecioEnPesos,
} from "./TarjetaProducto.js";

afterEach(() => {
  cleanup();
});

describe("TarjetaProducto", () => {
  it("muestra el nombre como encabezado, el precio en pesos y el stock cuando hay stock disponible", () => {
    const producto: Producto = {
      id: 1,
      nombre: "Miel de montaña",
      precio: 4500,
      stock: 15,
      categoria: "Almacén",
    };

    render(<TarjetaProducto producto={producto} />);

    expect(
      screen.getByRole("heading", { level: 3, name: "Miel de montaña" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(formatearPrecioEnPesos(producto.precio)),
    ).toBeInTheDocument();
    expect(screen.getByText("Stock disponible: 15")).toBeInTheDocument();
    expect(screen.queryByText("Sin stock")).not.toBeInTheDocument();
  });

  it('muestra "Sin stock" y oculta el precio cuando el stock es 0', () => {
    const productoSinStock: Producto = {
      id: 2,
      nombre: "Quinoa orgánica",
      precio: 3200,
      stock: 0,
      categoria: "Granos",
    };

    render(<TarjetaProducto producto={productoSinStock} />);

    expect(
      screen.getByRole("heading", { level: 3, name: "Quinoa orgánica" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Sin stock")).toBeInTheDocument();
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Stock disponible/i)).not.toBeInTheDocument();
  });

  it("muestra precio y stock correctamente en el caso borde de 1 unidad disponible", () => {
    const productoUltimaUnidad: Producto = {
      id: 3,
      nombre: "Dulce de cayote",
      precio: 850,
      stock: 1,
      categoria: "Dulces",
    };

    render(<TarjetaProducto producto={productoUltimaUnidad} />);

    expect(
      screen.getByRole("heading", { level: 3, name: "Dulce de cayote" }),
    ).toBeInTheDocument();
    expect(screen.getByText("$850")).toBeInTheDocument();
    expect(screen.getByText("Stock disponible: 1")).toBeInTheDocument();
    expect(screen.queryByText("Sin stock")).not.toBeInTheDocument();
  });
});
