import { useEffect, useState } from "react";
import { crearPedidoApi, ErrorApi } from "../api/cliente.js";
import {
  calcularDescuentoMayorista,
  calcularTotal,
  UMBRAL_DESCUENTO_MAYORISTA,
} from "../carrito/calcularTotal.js";
import { cargarProductos } from "../catalogo/catalogoSlice.js";
import {
  formatearPrecioEnPesos,
  TarjetaProducto,
} from "../catalogo/TarjetaProducto.js";
import { useAppDispatch, useAppSelector } from "../hooks.js";
import {
  COOPERATIVAS_DISPONIBLES,
  type Producto,
  type SesionCabeceras,
} from "../types.js";
import estilos from "./VistaComprador.module.css";

interface LineaCarrito {
  readonly producto: Producto;
  readonly cantidad: number;
}

interface PropiedadesVistaComprador {
  readonly sesion: SesionCabeceras;
}

/**
 * Vista principal para el rol `comprador` (RF2 catálogo en tiempo real + RF3 pedido con control 409).
 */
export function VistaComprador({ sesion }: PropiedadesVistaComprador) {
  const dispatch = useAppDispatch();
  const productos = useAppSelector((state) => state.catalogo.productos);
  const estadoCatalogo = useAppSelector((state) => state.catalogo.estado);
  const errorCatalogo = useAppSelector((state) => state.catalogo.error);

  const [cooperativaId, setCooperativaId] = useState<number>(1);
  const [lineas, setLineas] = useState<readonly LineaCarrito[]>([]);
  const [confirmando, setConfirmando] = useState(false);
  const [errorPedido, setErrorPedido] = useState<string | null>(null);
  const [confirmacionPedido, setConfirmacionPedido] = useState<string | null>(
    null,
  );

  useEffect(() => {
    void dispatch(cargarProductos(cooperativaId));
  }, [dispatch, cooperativaId]);

  function cambiarCooperativa(nuevoId: number): void {
    setCooperativaId(nuevoId);
    setLineas([]);
    setErrorPedido(null);
    setConfirmacionPedido(null);
  }

  function agregarAlCarrito(producto: Producto): void {
    setErrorPedido(null);
    setConfirmacionPedido(null);
    setLineas((actuales) => {
      const existente = actuales.find(
        (linea) => linea.producto.id === producto.id,
      );
      if (existente) {
        return actuales.map((linea) =>
          linea.producto.id === producto.id
            ? { ...linea, producto, cantidad: linea.cantidad + 1 }
            : linea,
        );
      }
      return [...actuales, { producto, cantidad: 1 }];
    });
  }

  function actualizarCantidad(productoId: number, nuevaCantidad: number): void {
    setErrorPedido(null);
    setConfirmacionPedido(null);
    if (!Number.isInteger(nuevaCantidad) || nuevaCantidad < 1) {
      return;
    }
    setLineas((actuales) =>
      actuales.map((linea) =>
        linea.producto.id === productoId
          ? { ...linea, cantidad: nuevaCantidad }
          : linea,
      ),
    );
  }

  function quitarDelCarrito(productoId: number): void {
    setErrorPedido(null);
    setLineas((actuales) =>
      actuales.filter((linea) => linea.producto.id !== productoId),
    );
  }

  const subtotalBruto = lineas.reduce(
    (acumulado, linea) => acumulado + linea.producto.precio * linea.cantidad,
    0,
  );
  const totalConDescuento = calcularTotal(
    lineas.map((linea) => ({
      precio: linea.producto.precio,
      cantidad: linea.cantidad,
    })),
  );
  const ahorroMayorista = Math.max(
    0,
    Math.round((subtotalBruto - totalConDescuento + Number.EPSILON) * 100) /
      100,
  );

  async function confirmarPedido(): Promise<void> {
    if (lineas.length === 0) {
      return;
    }
    setConfirmando(true);
    setErrorPedido(null);
    setConfirmacionPedido(null);

    try {
      const pedidoCreado = await crearPedidoApi(sesion, {
        cooperativaId,
        items: lineas.map((linea) => ({
          productoId: linea.producto.id,
          cantidad: linea.cantidad,
        })),
      });

      setLineas([]);
      setConfirmacionPedido(
        `Pedido ${pedidoCreado.id} confirmado en estado "${pedidoCreado.estado}" por ${formatearPrecioEnPesos(pedidoCreado.total)}.`,
      );
      void dispatch(cargarProductos(cooperativaId));
    } catch (error: unknown) {
      if (error instanceof ErrorApi) {
        setErrorPedido(
          error.codigoEstado === 409
            ? `Stock insuficiente (409): ${error.message}. Ajustá las cantidades antes de volver a confirmar.`
            : error.message,
        );
      } else {
        setErrorPedido("No se pudo confirmar el pedido.");
      }
    } finally {
      setConfirmando(false);
    }
  }

  const cooperativaActual = COOPERATIVAS_DISPONIBLES.find(
    (coop) => coop.id === cooperativaId,
  );

  return (
    <div className={estilos.contenedor}>
      <section className={estilos.barraCooperativa} aria-label="Cooperativa">
        <label htmlFor="selector-cooperativa" className={estilos.etiquetaSelector}>
          Cooperativa productora
        </label>
        <select
          id="selector-cooperativa"
          className={estilos.selector}
          value={cooperativaId}
          onChange={(evento) => cambiarCooperativa(Number(evento.target.value))}
        >
          {COOPERATIVAS_DISPONIBLES.map((coop) => (
            <option key={coop.id} value={coop.id}>
              Cooperativa {coop.id} · {coop.nombre}
            </option>
          ))}
        </select>
      </section>

      <div className={estilos.disposicion}>
        <section
          className={estilos.seccionCatalogo}
          aria-labelledby="titulo-catalogo-comprador"
        >
          <h2 id="titulo-catalogo-comprador" className={estilos.tituloSeccion}>
            Catálogo · {cooperativaActual?.nombre ?? `Cooperativa ${cooperativaId}`}
          </h2>

          {estadoCatalogo === "cargando" && (
            <p className={estilos.mensajeSecundario} role="status">
              Cargando productos...
            </p>
          )}

          {estadoCatalogo === "error" && (
            <p className={estilos.alertaError} role="alert">
              {errorCatalogo ?? "No se pudieron cargar los productos."}
            </p>
          )}

          {estadoCatalogo === "listo" && productos.length === 0 && (
            <p className={estilos.mensajeSecundario}>
              No hay productos disponibles en esta cooperativa.
            </p>
          )}

          {estadoCatalogo === "listo" && productos.length > 0 && (
            <div className={estilos.grillaProductos}>
              {productos.map((producto) => (
                <TarjetaProducto
                  key={producto.id}
                  producto={producto}
                  onAgregarAlCarrito={agregarAlCarrito}
                />
              ))}
            </div>
          )}
        </section>

        <aside
          className={estilos.panelCarrito}
          aria-labelledby="titulo-carrito-comprador"
        >
          <h2 id="titulo-carrito-comprador" className={estilos.tituloSeccion}>
            Tu pedido
          </h2>

          <p className={estilos.notaMayorista}>
            Descuento mayorista del 10 % desde {UMBRAL_DESCUENTO_MAYORISTA}{" "}
            unidades del mismo producto.
          </p>

          {errorPedido !== null && (
            <p className={estilos.alertaError} role="alert">
              {errorPedido}
            </p>
          )}

          {confirmacionPedido !== null && (
            <p className={estilos.alertaExito} role="status">
              {confirmacionPedido}
            </p>
          )}

          {lineas.length === 0 ? (
            <p className={estilos.mensajeSecundario}>
              Agregá productos del catálogo para armar tu pedido.
            </p>
          ) : (
            <>
              <ul className={estilos.listaCarrito}>
                {lineas.map((linea) => {
                  const aplicaMayorista =
                    calcularDescuentoMayorista(linea.cantidad) > 0;
                  return (
                    <li
                      key={linea.producto.id}
                      className={estilos.itemCarrito}
                    >
                      <div className={estilos.cabeceraItem}>
                        <div>
                          <p className={estilos.nombreItem}>
                            {linea.producto.nombre}
                          </p>
                          <p className={estilos.precioUnitario}>
                            {formatearPrecioEnPesos(linea.producto.precio)} c/u
                            · Stock: {linea.producto.stock}
                          </p>
                          {aplicaMayorista && (
                            <span className={estilos.badgeMayorista}>
                              10 % descuento mayorista
                            </span>
                          )}
                        </div>
                      </div>

                      <div className={estilos.controlesItem}>
                        <div className={estilos.grupoCantidad}>
                          <button
                            type="button"
                            className={estilos.botonCantidad}
                            aria-label={`Restar una unidad de ${linea.producto.nombre}`}
                            onClick={() =>
                              actualizarCantidad(
                                linea.producto.id,
                                linea.cantidad - 1,
                              )
                            }
                            disabled={linea.cantidad <= 1 || confirmando}
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min={1}
                            className={estilos.inputCantidad}
                            aria-label={`Cantidad de ${linea.producto.nombre}`}
                            value={linea.cantidad}
                            disabled={confirmando}
                            onChange={(evento) => {
                              const valor = Number(evento.target.value);
                              if (Number.isInteger(valor) && valor >= 1) {
                                actualizarCantidad(linea.producto.id, valor);
                              }
                            }}
                          />
                          <button
                            type="button"
                            className={estilos.botonCantidad}
                            aria-label={`Sumar una unidad de ${linea.producto.nombre}`}
                            onClick={() =>
                              actualizarCantidad(
                                linea.producto.id,
                                linea.cantidad + 1,
                              )
                            }
                            disabled={confirmando}
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          className={estilos.botonQuitar}
                          disabled={confirmando}
                          onClick={() => quitarDelCarrito(linea.producto.id)}
                        >
                          Quitar
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className={estilos.resumenTotales}>
                <div className={estilos.filaTotal}>
                  <span>Subtotal</span>
                  <span>{formatearPrecioEnPesos(subtotalBruto)}</span>
                </div>
                {ahorroMayorista > 0 && (
                  <div className={estilos.filaTotal}>
                    <span>Descuento mayorista (10 %)</span>
                    <span>-{formatearPrecioEnPesos(ahorroMayorista)}</span>
                  </div>
                )}
                <div className={estilos.filaTotalFinal}>
                  <span>Total estimado</span>
                  <span>{formatearPrecioEnPesos(totalConDescuento)}</span>
                </div>
              </div>

              <button
                type="button"
                className={estilos.botonConfirmar}
                disabled={confirmando}
                onClick={() => void confirmarPedido()}
              >
                {confirmando ? "Confirmando pedido..." : "Confirmar pedido"}
              </button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
