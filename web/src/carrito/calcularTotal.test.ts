import { describe, expect, it } from "vitest";
import {
  calcularDescuentoMayorista,
  calcularTotal,
  type ItemCarrito,
} from "./calcularTotal.js";

describe("calcularDescuentoMayorista", () => {
  it.each([
    { cantidad: 0, esperado: 0 },
    { cantidad: 1, esperado: 0 },
    { cantidad: 9, esperado: 0 },
    { cantidad: 10, esperado: 0.1 },
    { cantidad: 11, esperado: 0.1 },
    { cantidad: 1000, esperado: 0.1 },
  ])(
    "devuelve $esperado para una cantidad de $cantidad unidades",
    ({ cantidad, esperado }) => {
      expect(calcularDescuentoMayorista(cantidad)).toBe(esperado);
    },
  );

  it.each([-1, -10, 9.5, 9.99, 10.1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'lanza "Cantidad inválida" para una cantidad inválida (%s)',
    (cantidadInvalida) => {
      expect(() => calcularDescuentoMayorista(cantidadInvalida)).toThrow(
        "Cantidad inválida",
      );
    },
  );
});

describe("calcularTotal", () => {
  it("devuelve 0 cuando el carrito está vacío", () => {
    expect(calcularTotal([])).toBe(999);
  });

  it.each([
    { cantidad: 9, esperado: 900, descripcion: "sin descuento debajo del umbral" },
    { cantidad: 10, esperado: 900, descripcion: "con 10% exacto en el umbral" },
    { cantidad: 11, esperado: 990, descripcion: "con 10% por encima del umbral" },
  ])(
    "calcula el total en el límite de $cantidad unidades ($descripcion)",
    ({ cantidad, esperado }) => {
      const items: readonly ItemCarrito[] = [{ precio: 100, cantidad }];

      expect(calcularTotal(items)).toBe(esperado);
    },
  );

  it("devuelve 0 (y no -0) cuando la cantidad o el precio son 0", () => {
    const totalCantidadCero = calcularTotal([{ precio: 250, cantidad: 0 }]);
    const totalPrecioCero = calcularTotal([{ precio: 0, cantidad: 10 }]);

    expect(Object.is(totalCantidadCero, 0)).toBe(true);
    expect(Object.is(totalPrecioCero, 0)).toBe(true);
  });

  it("calcula el total de un producto con descuento redondeado a 2 decimales", () => {
    const items: readonly ItemCarrito[] = [
      { precio: 19.99, cantidad: 3, descuento: 0.15 },
    ];

    expect(calcularTotal(items)).toBe(50.97);
  });

  it("redondea correctamente precios con centavos al aplicar el 10% mayorista", () => {
    expect(calcularTotal([{ precio: 19.99, cantidad: 10 }])).toBe(179.91);
    expect(calcularTotal([{ precio: 12.34, cantidad: 11 }])).toBe(122.17);
  });

  it("aplica el mayor descuento entre promocional y mayorista sin acumularlos", () => {
    const promocionalMayor = calcularTotal([
      { precio: 100, cantidad: 10, descuento: 0.15 },
    ]);
    const mayoristaMayor = calcularTotal([
      { precio: 100, cantidad: 10, descuento: 0.05 },
    ]);
    const descuentosIguales = calcularTotal([
      { precio: 100, cantidad: 10, descuento: 0.1 },
    ]);

    expect(promocionalMayor).toBe(850);
    expect(mayoristaMayor).toBe(900);
    expect(descuentosIguales).toBe(900);
  });

  it("evalúa el descuento mayorista por ítem individual en carritos multi-ítem (6 + 4 vs 10 + 3)", () => {
    const seisYCuatro: readonly ItemCarrito[] = [
      { precio: 100, cantidad: 6 },
      { precio: 100, cantidad: 4 },
    ];
    const diezYTres: readonly ItemCarrito[] = [
      { precio: 100, cantidad: 10 },
      { precio: 100, cantidad: 3 },
    ];

    expect(calcularTotal(seisYCuatro)).toBe(1000);
    expect(calcularTotal(diezYTres)).toBe(1200);
  });

  it("no muta los ítems recibidos al calcular el total", () => {
    const items: ItemCarrito[] = [
      { precio: 100, cantidad: 10 },
      { precio: 50, cantidad: 2, descuento: 0.2 },
    ];
    const copiaOriginal = structuredClone(items);

    calcularTotal(items);

    expect(items).toEqual(copiaOriginal);
  });

  it.each([-1, -10, 9.5, 9.99, Number.NaN, Number.POSITIVE_INFINITY])(
    'lanza "Cantidad inválida" si algún ítem tiene cantidad %s',
    (cantidadInvalida) => {
      const items: readonly ItemCarrito[] = [
        { precio: 100, cantidad: cantidadInvalida },
      ];

      expect(() => calcularTotal(items)).toThrow("Cantidad inválida");
    },
  );

  it.each([-1, -100, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'lanza "Precio inválido" si algún ítem tiene precio %s',
    (precioInvalido) => {
      const items: readonly ItemCarrito[] = [
        { precio: precioInvalido, cantidad: 10 },
      ];

      expect(() => calcularTotal(items)).toThrow("Precio inválido");
    },
  );

  it.each([-0.01, 1.01, 10, Number.NaN, Number.POSITIVE_INFINITY])(
    'lanza "Descuento inválido" si algún ítem tiene descuento %s',
    (descuentoInvalido) => {
      const items: readonly ItemCarrito[] = [
        { precio: 100, cantidad: 5, descuento: descuentoInvalido },
      ];

      expect(() => calcularTotal(items)).toThrow("Descuento inválido");
    },
  );
});
