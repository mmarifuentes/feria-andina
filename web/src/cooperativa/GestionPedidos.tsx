import { useCallback, useEffect, useState } from "react";
import {
  cambiarEstadoPedidoApi,
  ErrorApi,
  listarPedidosApi,
} from "../api/cliente.js";
import { formatearPrecioEnPesos } from "../catalogo/TarjetaProducto.js";
import type { EstadoPedido, Pedido, SesionCabeceras } from "../types.js";
import estilos from "./GestionPedidos.module.css";

type FiltroEstado = "todos" | EstadoPedido;

const FILTROS_ESTADO: readonly {
  readonly valor: FiltroEstado;
  readonly etiqueta: string;
}[] = [
  { valor: "todos", etiqueta: "Todos" },
  { valor: "recibido", etiqueta: "Recibido" },
  { valor: "preparado", etiqueta: "Preparado" },
  { valor: "entregado", etiqueta: "Entregado" },
];

/**
 * Devuelve el único siguiente estado permitido por el flujo estricto RF4
 * (`recibido -> preparado -> entregado`), o `null` si ya está entregado.
 */
export function obtenerSiguienteEstado(
  estadoActual: EstadoPedido,
): EstadoPedido | null {
  if (estadoActual === "recibido") {
    return "preparado";
  }
  if (estadoActual === "preparado") {
    return "entregado";
  }
  return null;
}

function claseBadgeEstado(estado: EstadoPedido): string {
  if (estado === "recibido") {
    return `${estilos.badge} ${estilos.badgeRecibido}`;
  }
  if (estado === "preparado") {
    return `${estilos.badge} ${estilos.badgePreparado}`;
  }
  return `${estilos.badge} ${estilos.badgeEntregado}`;
}

interface PropiedadesGestionPedidos {
  readonly sesion: SesionCabeceras;
}

/**
 * Pestaña «Pedidos» para el rol cooperativa: listado filtrable y avance estricto de estado (RF4).
 */
export function GestionPedidos({ sesion }: PropiedadesGestionPedidos) {
  const [filtro, setFiltro] = useState<FiltroEstado>("todos");
  const [pedidos, setPedidos] = useState<readonly Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [actualizandoId, setActualizandoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const cargarPedidos = useCallback(async (): Promise<void> => {
    setCargando(true);
    setError(null);
    try {
      const lista = await listarPedidosApi(
        sesion,
        filtro === "todos" ? undefined : filtro,
      );
      setPedidos(lista);
    } catch (err: unknown) {
      setError(
        err instanceof ErrorApi
          ? err.message
          : "No se pudieron cargar los pedidos.",
      );
    } finally {
      setCargando(false);
    }
  }, [sesion, filtro]);

  useEffect(() => {
    void cargarPedidos();
  }, [cargarPedidos]);

  async function avanzarEstado(pedido: Pedido): Promise<void> {
    const siguiente = obtenerSiguienteEstado(pedido.estado);
    if (siguiente === null) {
      return;
    }

    setActualizandoId(pedido.id);
    setError(null);
    setMensaje(null);

    try {
      const actualizado = await cambiarEstadoPedidoApi(
        sesion,
        pedido.id,
        siguiente,
      );
      setPedidos((actuales) => {
        if (filtro !== "todos" && actualizado.estado !== filtro) {
          return actuales.filter((item) => item.id !== actualizado.id);
        }
        return actuales.map((item) =>
          item.id === actualizado.id ? actualizado : item,
        );
      });
      setMensaje(
        `Pedido ${actualizado.id} actualizado a estado "${actualizado.estado}".`,
      );
    } catch (err: unknown) {
      setError(
        err instanceof ErrorApi
          ? err.message
          : "No se pudo cambiar el estado del pedido.",
      );
    } finally {
      setActualizandoId(null);
    }
  }

  return (
    <div className={estilos.contenedor}>
      <section className={estilos.barraFiltro} aria-label="Filtrar pedidos">
        <span className={estilos.etiquetaFiltro}>Filtrar por estado</span>
        <div className={estilos.grupoFiltros} role="group" aria-label="Estados de pedido">
          {FILTROS_ESTADO.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              className={
                filtro === opcion.valor
                  ? `${estilos.botonFiltro} ${estilos.botonFiltroActivo}`
                  : estilos.botonFiltro
              }
              aria-pressed={filtro === opcion.valor}
              onClick={() => {
                setMensaje(null);
                setFiltro(opcion.valor);
              }}
            >
              {opcion.etiqueta}
            </button>
          ))}
        </div>
      </section>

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

      {cargando ? (
        <p className={estilos.mensajeSecundario} role="status">
          Cargando pedidos...
        </p>
      ) : pedidos.length === 0 ? (
        <p className={estilos.mensajeSecundario}>
          No hay pedidos para el filtro seleccionado.
        </p>
      ) : (
        <div className={estilos.listaPedidos}>
          {pedidos.map((pedido) => {
            const siguienteEstado = obtenerSiguienteEstado(pedido.estado);
            return (
              <article key={pedido.id} className={estilos.tarjetaPedido}>
                <header className={estilos.cabeceraPedido}>
                  <div>
                    <h3 className={estilos.idPedido}>Pedido {pedido.id}</h3>
                    <p className={estilos.fechaPedido}>
                      Fecha: {pedido.creadoEn.slice(0, 10)}
                    </p>
                  </div>
                  <span className={claseBadgeEstado(pedido.estado)}>
                    {pedido.estado}
                  </span>
                </header>

                <ul className={estilos.listaItems}>
                  {pedido.items.map((item) => (
                    <li key={item.productoId}>
                      Producto #{item.productoId} · {item.cantidad} u. ×{" "}
                      {formatearPrecioEnPesos(item.precioUnitario)} ={" "}
                      <strong>{formatearPrecioEnPesos(item.subtotal)}</strong>
                    </li>
                  ))}
                </ul>

                <footer className={estilos.piePedido}>
                  <p className={estilos.totalPedido}>
                    Total: {formatearPrecioEnPesos(pedido.total)}
                  </p>

                  {siguienteEstado !== null ? (
                    <button
                      type="button"
                      className={estilos.botonAccion}
                      disabled={actualizandoId === pedido.id}
                      onClick={() => void avanzarEstado(pedido)}
                    >
                      {actualizandoId === pedido.id
                        ? "Actualizando..."
                        : siguienteEstado === "preparado"
                          ? "Marcar como preparado"
                          : "Marcar como entregado"}
                    </button>
                  ) : (
                    <p className={estilos.estadoFinal}>Pedido entregado</p>
                  )}
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
