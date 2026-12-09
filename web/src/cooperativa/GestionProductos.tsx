import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  actualizarProductoApi,
  crearProductoApi,
  eliminarProductoApi,
  ErrorApi,
  listarProductosApi,
} from "../api/cliente.js";
import { formatearPrecioEnPesos } from "../catalogo/TarjetaProducto.js";
import type { Producto, SesionCabeceras } from "../types.js";
import estilos from "./GestionProductos.module.css";

interface PropiedadesGestionProductos {
  readonly sesion: SesionCabeceras;
  readonly cooperativaId: number;
}

/**
 * Pestaña «Mis Productos» para el rol cooperativa: alta, edición de precio/stock y baja lógica (RF2).
 */
export function GestionProductos({
  sesion,
  cooperativaId,
}: PropiedadesGestionProductos) {
  const [productos, setProductos] = useState<readonly Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const [productoEditandoId, setProductoEditandoId] = useState<number | null>(
    null,
  );
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("");
  const [precio, setPrecio] = useState("");
  const [stock, setStock] = useState("");

  const recargarProductos = useCallback(async (): Promise<void> => {
    setCargando(true);
    setError(null);
    try {
      const lista = await listarProductosApi(cooperativaId);
      setProductos(lista);
    } catch (err: unknown) {
      setError(
        err instanceof ErrorApi
          ? err.message
          : "No se pudieron cargar los productos.",
      );
    } finally {
      setCargando(false);
    }
  }, [cooperativaId]);

  useEffect(() => {
    void recargarProductos();
  }, [recargarProductos]);

  function limpiarFormulario(): void {
    setProductoEditandoId(null);
    setNombre("");
    setCategoria("");
    setPrecio("");
    setStock("");
  }

  function iniciarEdicion(producto: Producto): void {
    setProductoEditandoId(producto.id);
    setNombre(producto.nombre);
    setCategoria(producto.categoria);
    setPrecio(String(producto.precio));
    setStock(String(producto.stock));
    setError(null);
    setMensaje(null);
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    setError(null);
    setMensaje(null);

    const precioNumero = Number(precio);
    const stockNumero = Number(stock);

    if (nombre.trim().length === 0 || categoria.trim().length === 0) {
      setError("Completá el nombre y la categoría del producto.");
      return;
    }

    if (!Number.isFinite(precioNumero) || precioNumero <= 0) {
      setError("El precio debe ser un número mayor a 0.");
      return;
    }

    if (!Number.isInteger(stockNumero) || stockNumero < 0) {
      setError("El stock debe ser un entero mayor o igual a 0.");
      return;
    }

    setGuardando(true);
    try {
      const payload = {
        nombre: nombre.trim(),
        categoria: categoria.trim(),
        precio: precioNumero,
        stock: stockNumero,
      };

      if (productoEditandoId === null) {
        const creado = await crearProductoApi(sesion, payload);
        setMensaje(`Producto "${creado.nombre}" creado correctamente.`);
      } else {
        const actualizado = await actualizarProductoApi(
          sesion,
          productoEditandoId,
          payload,
        );
        setMensaje(`Producto "${actualizado.nombre}" actualizado correctamente.`);
      }

      limpiarFormulario();
      await recargarProductos();
    } catch (err: unknown) {
      setError(
        err instanceof ErrorApi
          ? err.message
          : "No se pudo guardar el producto.",
      );
    } finally {
      setGuardando(false);
    }
  }

  async function manejarBaja(producto: Producto): Promise<void> {
    setError(null);
    setMensaje(null);
    try {
      await eliminarProductoApi(sesion, producto.id);
      if (productoEditandoId === producto.id) {
        limpiarFormulario();
      }
      setMensaje(`Producto "${producto.nombre}" dado de baja.`);
      await recargarProductos();
    } catch (err: unknown) {
      setError(
        err instanceof ErrorApi
          ? err.message
          : "No se pudo dar de baja el producto.",
      );
    }
  }

  return (
    <div className={estilos.contenedor}>
      <section className={estilos.tarjetaFormulario}>
        <h2 className={estilos.titulo}>
          {productoEditandoId === null
            ? "Nuevo producto"
            : `Editar producto #${productoEditandoId}`}
        </h2>

        {error !== null && (
          <p className={estilos.alertaError} role="alert">
            {error}
          </p>
        )}

        {mensaje !== null && (
          <p className={estilos.alertaExito} role="status">
            {mensaje}
          </p>
        )}

        <form className={estilos.formulario} onSubmit={(e) => void manejarEnvio(e)} noValidate>
          <div className={estilos.campo}>
            <label htmlFor="prod-nombre" className={estilos.etiqueta}>
              Nombre
            </label>
            <input
              id="prod-nombre"
              type="text"
              className={estilos.entrada}
              value={nombre}
              onChange={(evento) => setNombre(evento.target.value)}
              placeholder="Ej. Miel de montaña"
              disabled={guardando}
            />
          </div>

          <div className={estilos.campo}>
            <label htmlFor="prod-categoria" className={estilos.etiqueta}>
              Categoría
            </label>
            <input
              id="prod-categoria"
              type="text"
              className={estilos.entrada}
              value={categoria}
              onChange={(evento) => setCategoria(evento.target.value)}
              placeholder="Ej. Almacén"
              disabled={guardando}
            />
          </div>

          <div className={estilos.campo}>
            <label htmlFor="prod-precio" className={estilos.etiqueta}>
              Precio ($)
            </label>
            <input
              id="prod-precio"
              type="number"
              min={1}
              step={0.01}
              className={estilos.entrada}
              value={precio}
              onChange={(evento) => setPrecio(evento.target.value)}
              placeholder="4500"
              disabled={guardando}
            />
          </div>

          <div className={estilos.campo}>
            <label htmlFor="prod-stock" className={estilos.etiqueta}>
              Stock disponible
            </label>
            <input
              id="prod-stock"
              type="number"
              min={0}
              step={1}
              className={estilos.entrada}
              value={stock}
              onChange={(evento) => setStock(evento.target.value)}
              placeholder="15"
              disabled={guardando}
            />
          </div>

          <div className={estilos.accionesFormulario}>
            <button
              type="submit"
              className={estilos.botonPrimario}
              disabled={guardando}
            >
              {guardando
                ? "Guardando..."
                : productoEditandoId === null
                  ? "Crear producto"
                  : "Guardar cambios"}
            </button>
            {productoEditandoId !== null && (
              <button
                type="button"
                className={estilos.botonSecundario}
                onClick={limpiarFormulario}
                disabled={guardando}
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>
      </section>

      <section aria-labelledby="titulo-mis-productos">
        <h2 id="titulo-mis-productos" className={estilos.titulo}>
          Catálogo activo ({productos.length})
        </h2>

        {cargando ? (
          <p className={estilos.mensajeSecundario} role="status">
            Cargando productos...
          </p>
        ) : productos.length === 0 ? (
          <p className={estilos.mensajeSecundario}>
            No hay productos activos en tu cooperativa.
          </p>
        ) : (
          <div className={estilos.listaProductos}>
            {productos.map((producto) => (
              <article key={producto.id} className={estilos.tarjetaProducto}>
                <h3 className={estilos.nombreProducto}>{producto.nombre}</h3>
                <p className={estilos.metaProducto}>{producto.categoria}</p>
                <p className={estilos.precioProducto}>
                  {formatearPrecioEnPesos(producto.precio)}
                </p>
                <p className={estilos.metaProducto}>
                  {producto.stock === 0
                    ? "Sin stock"
                    : `Stock disponible: ${producto.stock}`}
                </p>
                <div className={estilos.accionesTarjeta}>
                  <button
                    type="button"
                    className={estilos.botonEditar}
                    onClick={() => iniciarEdicion(producto)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className={estilos.botonPeligro}
                    onClick={() => void manejarBaja(producto)}
                  >
                    Dar de baja
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
