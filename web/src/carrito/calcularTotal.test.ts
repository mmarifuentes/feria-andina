import { describe, expect, it } from "vitest";
import { calcularTotal } from "./calcularTotal.js";

describe("calcularTotal", () => {
  it("devuelve cero para un carrito vacío", () => {
    expect(calcularTotal([])).toBe(0);
  });

  it("aplica el descuento al precio por cantidad y redondea el total", () => {
    expect(calcularTotal([{ precio: 19.99, cantidad: 2, descuento: 0.15 }])).toBe(33.98);
  });

  it("lanza un error si alguna cantidad es negativa", () => {
    expect(() => calcularTotal([{ precio: 10, cantidad: -1 }])).toThrowError(
      new Error("Cantidad inválida"),
    );
  });
});
