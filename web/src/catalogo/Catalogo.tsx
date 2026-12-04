import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../hooks.js";
import { cargarProductos } from "./catalogoSlice.js";
import { TarjetaProducto } from "./TarjetaProducto.js";
import estilos from "./Catalogo.module.css";

/**
 * Propiedades recibidas por el componente `Catalogo`.
 */
export interface PropiedadesCatalogo {
  readonly cooperativaId: number;
}

/**
 * Muestra el catálogo de productos de una cooperativa cargándolo desde la API mediante Redux.
 *
 * Despacha `cargarProductos(cooperativaId)` al montarse o al cambiar la cooperativa,
 * y presenta estados claros de carga, error (`role="alert"`) y listado de tarjetas.
 */
export function Catalogo({ cooperativaId }: PropiedadesCatalogo) {
  const dispatch = useAppDispatch();
  const productos = useAppSelector((state) => state.catalogo.productos);
  const estado = useAppSelector((state) => state.catalogo.estado);
  const error = useAppSelector((state) => state.catalogo.error);

  useEffect(() => {
    void dispatch(cargarProductos(cooperativaId));
  }, [dispatch, cooperativaId]);

  if (estado === "cargando") {
    return (
      <section className={estilos.contenedor} aria-busy="true">
        <p className={estilos.mensajeCarga} role="status">
          Cargando productos...
        </p>
      </section>
    );
  }

  if (estado === "error") {
    return (
      <section className={estilos.contenedor}>
        <p className={estilos.mensajeError} role="alert">
          {error ?? "No se pudieron cargar los productos del catálogo."}
        </p>
      </section>
    );
  }

  if (estado === "listo" && productos.length === 0) {
    return (
      <section className={estilos.contenedor}>
        <p className={estilos.mensajeVacio}>
          No hay productos disponibles en esta cooperativa.
        </p>
      </section>
    );
  }

  return (
    <section className={estilos.contenedor}>
      <div className={estilos.grilla}>
        {productos.map((producto) => (
          <TarjetaProducto key={producto.id} producto={producto} />
        ))}
      </div>
    </section>
  );
}
