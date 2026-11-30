import { describe, expect, it } from "vitest";
import { calcularTotal } from "./calcularTotal.js";

describe("calcularTotal", () => {
  it("devuelve 0 cuando el carrito está vacío", () => {
    expect(calcularTotal([])).toBe(0);
  });

  it("calcula el total de un producto con descuento redondeado a 2 decimales", () => {
    const items = [{ precio: 19.99, cantidad: 3, descuento: 0.15 }];

    expect(calcularTotal(items)).toBe(50.97);
  });

  it('lanza un error "Cantidad inválida" si algún ítem tiene cantidad negativa', () => {
    const items = [{ precio: 100, cantidad: -1 }];

    expect(() => calcularTotal(items)).toThrow("Cantidad inválida");
  });
});
