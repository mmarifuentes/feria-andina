export interface ItemCarrito {
  precio: number;
  cantidad: number;
  descuento?: number;
}

/**
 * Redondea un valor numérico a 2 decimales.
 */
function redondearADosDecimales(valor: number): number {
  const redondeado = Math.round((valor + Number.EPSILON) * 100) / 100;
  return Object.is(redondeado, -0) ? 0 : redondeado;
}

/**
 * Calcula el subtotal de un ítem aplicando su descuento (entre 0 y 1).
 */
function calcularSubtotalItem(item: ItemCarrito): number {
  if (item.cantidad < 0) {
    throw new Error("Cantidad inválida");
  }

  const descuento = item.descuento ?? 0;
  return item.precio * item.cantidad * (1 - descuento);
}

/**
 * Calcula el total del carrito redondeado a 2 decimales.
 */
export function calcularTotal(items: readonly ItemCarrito[]): number {
  const totalSinRedondear = items.reduce(
    (acumulado, item) => acumulado + calcularSubtotalItem(item),
    0,
  );

  return redondearADosDecimales(totalSinRedondear);
}
