export interface ItemCarrito {
  precio: number;
  cantidad: number;
  descuento?: number;
}

/**
 * Cantidad mínima de unidades por ítem para activar el descuento mayorista.
 */
export const UMBRAL_DESCUENTO_MAYORISTA = 10;

/**
 * Porcentaje de descuento mayorista expresado en formato decimal (10 % = 0.1).
 */
export const PORCENTAJE_DESCUENTO_MAYORISTA = 0.1;

/**
 * Redondea un valor numérico a 2 decimales evitando `-0`.
 */
function redondearADosDecimales(valor: number): number {
  const redondeado = Math.round((valor + Number.EPSILON) * 100) / 100;
  return Object.is(redondeado, -0) ? 0 : redondeado;
}

/**
 * Valida que la cantidad de unidades sea un entero no negativo.
 */
function validarCantidad(cantidad: number): void {
  if (!Number.isInteger(cantidad) || cantidad < 0) {
    throw new Error("Cantidad inválida");
  }
}

/**
 * Valida que el precio unitario sea un número finito no negativo.
 */
function validarPrecio(precio: number): void {
  if (!Number.isFinite(precio) || precio < 0) {
    throw new Error("Precio inválido");
  }
}

/**
 * Valida que el descuento promocional esté dentro del rango `[0, 1]`.
 */
function validarDescuento(descuento: number): void {
  if (!Number.isFinite(descuento) || descuento < 0 || descuento > 1) {
    throw new Error("Descuento inválido");
  }
}

/**
 * Calcula el descuento mayorista para un ítem individual según su cantidad.
 * Desde 10 unidades aplica 10 % (`0.1`); con menos de 10 unidades devuelve `0`.
 */
export function calcularDescuentoMayorista(cantidad: number): number {
  validarCantidad(cantidad);

  return cantidad >= UMBRAL_DESCUENTO_MAYORISTA
    ? PORCENTAJE_DESCUENTO_MAYORISTA
    : 0;
}

/**
 * Calcula el subtotal de un ítem aplicando el mayor descuento entre el promocional
 * (`item.descuento ?? 0`) y el mayorista, sin acumularlos.
 */
function calcularSubtotalItem(item: ItemCarrito): number {
  validarPrecio(item.precio);

  const descuentoMayorista = calcularDescuentoMayorista(item.cantidad);
  const descuentoPromocional = item.descuento ?? 0;
  validarDescuento(descuentoPromocional);

  const descuentoAplicado = Math.max(descuentoPromocional, descuentoMayorista);
  return item.precio * item.cantidad * (1 - descuentoAplicado);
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
