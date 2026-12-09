import { useEffect, useState } from "react";
import { ErrorApi, obtenerPanelVentasApi } from "../api/cliente.js";
import { formatearPrecioEnPesos } from "../catalogo/TarjetaProducto.js";
import type { PanelVentasRespuesta, SesionCabeceras } from "../types.js";
import estilos from "./PanelVentas.module.css";

interface PropiedadesPanelVentas {
  readonly sesion: SesionCabeceras;
}

/**
 * Pestaña «Panel de Ventas» para el rol cooperativa: resumen y tablas por producto y por mes `YYYY-MM` (RF5).
 */
export function PanelVentas({ sesion }: PropiedadesPanelVentas) {
  const [panel, setPanel] = useState<PanelVentasRespuesta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;

    async function cargar(): Promise<void> {
      setCargando(true);
      setError(null);
      try {
        const datos = await obtenerPanelVentasApi(sesion);
        if (!cancelado) {
          setPanel(datos);
        }
      } catch (err: unknown) {
        if (!cancelado) {
          setError(
            err instanceof ErrorApi
              ? err.message
              : "No se pudo cargar el panel de ventas.",
          );
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    void cargar();
    return () => {
      cancelado = true;
    };
  }, [sesion]);

  if (cargando) {
    return (
      <p className={estilos.mensajeCarga} role="status">
        Cargando panel de ventas...
      </p>
    );
  }

  if (error !== null) {
    return (
      <p className={estilos.alertaError} role="alert">
        {error}
      </p>
    );
  }

  if (panel === null) {
    return null;
  }

  const sinVentas =
    panel.resumen.totalPedidos === 0 &&
    panel.porProducto.length === 0 &&
    panel.porMes.length === 0;

  return (
    <div className={estilos.contenedor}>
      <section
        className={estilos.tarjetasResumen}
        aria-label="Resumen de ventas"
      >
        <article className={estilos.tarjetaMetrica}>
          <p className={estilos.etiquetaMetrica}>Pedidos registrados</p>
          <p className={estilos.valorMetrica}>{panel.resumen.totalPedidos}</p>
        </article>
        <article className={estilos.tarjetaMetrica}>
          <p className={estilos.etiquetaMetrica}>Unidades vendidas</p>
          <p className={estilos.valorMetrica}>{panel.resumen.totalUnidades}</p>
        </article>
        <article className={estilos.tarjetaMetrica}>
          <p className={estilos.etiquetaMetrica}>Facturación total</p>
          <p className={estilos.valorMetrica}>
            {formatearPrecioEnPesos(panel.resumen.montoTotal)}
          </p>
        </article>
      </section>

      {sinVentas ? (
        <p className={estilos.estadoVacio}>
          Todavía no hay ventas registradas para esta cooperativa.
        </p>
      ) : (
        <>
          <section
            className={estilos.bloqueTabla}
            aria-labelledby="titulo-ventas-producto"
          >
            <h2 id="titulo-ventas-producto" className={estilos.tituloTabla}>
              Ventas por producto
            </h2>
            <div className={estilos.contenedorTabla}>
              <table className={estilos.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col" className={estilos.celdaNumerica}>
                      Unidades
                    </th>
                    <th scope="col" className={estilos.celdaNumerica}>
                      Monto total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {panel.porProducto.map((fila) => (
                    <tr key={fila.productoId}>
                      <td>{fila.nombre}</td>
                      <td className={estilos.celdaNumerica}>
                        {fila.unidadesVendidas}
                      </td>
                      <td className={estilos.celdaNumerica}>
                        {formatearPrecioEnPesos(fila.montoTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section
            className={estilos.bloqueTabla}
            aria-labelledby="titulo-ventas-mes"
          >
            <h2 id="titulo-ventas-mes" className={estilos.tituloTabla}>
              Ventas por mes
            </h2>
            <div className={estilos.contenedorTabla}>
              <table className={estilos.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Mes</th>
                    <th scope="col" className={estilos.celdaNumerica}>
                      Pedidos
                    </th>
                    <th scope="col" className={estilos.celdaNumerica}>
                      Unidades
                    </th>
                    <th scope="col" className={estilos.celdaNumerica}>
                      Monto total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {panel.porMes.map((fila) => (
                    <tr key={fila.mes}>
                      <td>{fila.mes}</td>
                      <td className={estilos.celdaNumerica}>
                        {fila.cantidadPedidos}
                      </td>
                      <td className={estilos.celdaNumerica}>
                        {fila.unidadesVendidas}
                      </td>
                      <td className={estilos.celdaNumerica}>
                        {formatearPrecioEnPesos(fila.montoTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
