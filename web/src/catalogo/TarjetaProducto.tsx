import type { Producto } from "../types.js";
import estilos from "./TarjetaProducto.module.css";

/**
 * Propiedades recibidas por el componente `TarjetaProducto`.
 */
export interface PropiedadesTarjetaProducto {
  readonly producto: Producto;
  readonly onAgregarAlCarrito?: (producto: Producto) => void;
}

/**
 * Formatea un valor numérico como precio en pesos anteponiendo el símbolo `$`.
 */
export function formatearPrecioEnPesos(precio: number): string {
  return `$${precio.toLocaleString("es-AR")}`;
}

/**
 * Muestra la tarjeta individual de un producto del catálogo de Feria Andina.
 *
 * Renderiza el nombre del producto como encabezado `<h3>`, su categoría y,
 * cuando tiene stock disponible (`stock > 0`), el precio en pesos formateado con `$`
 * junto con la cantidad en stock. Si `stock === 0`, muestra `"Sin stock"` y oculta el precio.
 */
export function TarjetaProducto({
  producto,
  onAgregarAlCarrito,
}: PropiedadesTarjetaProducto) {
  const sinStock = producto.stock === 0;
  return (
    <article className={estilos.tarjeta}>
      <h3 className={estilos.nombre}>{producto.nombre}</h3>
      <p className={estilos.categoria}>{producto.categoria}</p>

      {sinStock ? (
        <p className={estilos.sinStock}>Sin stock</p>
      ) : (
        <>
          <div className={estilos.detalles}>
            <p className={estilos.precio}>
              {formatearPrecioEnPesos(producto.precio)}
            </p>
            <p className={estilos.stock}>Stock disponible: {producto.stock}</p>
          </div>
          {onAgregarAlCarrito !== undefined && (
            <button
              type="button"
              className={estilos.botonAgregar}
              onClick={() => onAgregarAlCarrito(producto)}
            >
              Agregar al pedido
            </button>
          )}
        </>
      )}
    </article>
  );
}
