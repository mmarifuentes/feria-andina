/**
 * Representa un producto disponible en el catálogo de una cooperativa de Feria Andina.
 */
export interface Producto {
  readonly id: number;
  readonly nombre: string;
  readonly precio: number;
  readonly stock: number;
  readonly categoria: string;
}
