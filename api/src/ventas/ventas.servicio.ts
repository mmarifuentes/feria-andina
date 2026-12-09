import type { QueryResultRow } from "pg";
import type { EjecutorConsulta } from "../productos/productos.servicio.js";
import type { RepositorioFeria } from "../repositorios/feria.repositorio.js";
import type {
  PanelVentasRespuesta,
  ResumenVentas,
  VentaPorMes,
  VentaPorProducto,
} from "../tipos/dominio.tipos.js";

/**
 * Consulta SQL parametrizada para obtener las ventas agrupadas por producto
 * de una cooperativa específica (`$1 = cooperativaId`).
 */
export const CONSULTA_VENTAS_POR_PRODUCTO = `
  SELECT
    ip.producto_id                                                     AS "productoId",
    pr.nombre                                                          AS "nombre",
    COALESCE(SUM(ip.cantidad), 0)::integer                             AS "unidadesVendidas",
    ROUND(COALESCE(SUM(ip.subtotal), 0)::numeric, 2)::double precision AS "montoTotal"
  FROM pedidos p
  INNER JOIN items_pedido ip
    ON ip.pedido_id = p.id
  INNER JOIN productos pr
    ON pr.id = ip.producto_id
  WHERE p.cooperativa_id = $1
  GROUP BY ip.producto_id, pr.nombre
  ORDER BY "montoTotal" DESC, pr.nombre ASC
`.trim();

/**
 * Consulta SQL parametrizada para obtener las ventas agrupadas por mes (`YYYY-MM`)
 * de una cooperativa específica (`$1 = cooperativaId`).
 */
export const CONSULTA_VENTAS_POR_MES = `
  SELECT
    TO_CHAR(DATE_TRUNC('month', p.creado_en), 'YYYY-MM')               AS "mes",
    COUNT(DISTINCT p.id)::integer                                      AS "cantidadPedidos",
    COALESCE(SUM(ip.cantidad), 0)::integer                             AS "unidadesVendidas",
    ROUND(COALESCE(SUM(ip.subtotal), 0)::numeric, 2)::double precision AS "montoTotal"
  FROM pedidos p
  INNER JOIN items_pedido ip
    ON ip.pedido_id = p.id
  WHERE p.cooperativa_id = $1
  GROUP BY DATE_TRUNC('month', p.creado_en)
  ORDER BY "mes" ASC
`.trim();

/**
 * Fila SQL tipada para el resultado de `CONSULTA_VENTAS_POR_PRODUCTO`.
 */
export interface FilaVentaPorProducto extends VentaPorProducto, QueryResultRow {}

/**
 * Fila SQL tipada para el resultado de `CONSULTA_VENTAS_POR_MES`.
 */
export interface FilaVentaPorMes extends VentaPorMes, QueryResultRow {}

/**
 * Subconjunto del repositorio compartido requerido por el panel de ventas (RF5).
 */
export type RepositorioVentas = Pick<
  RepositorioFeria,
  "listarPedidosPorCooperativa" | "buscarProductoPorId"
>;

function redondearImporte(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Calcula el resumen acumulado del panel a partir de las métricas agrupadas por mes.
 */
export function calcularResumenVentas(
  porMes: readonly VentaPorMes[],
): ResumenVentas {
  let totalPedidos = 0;
  let totalUnidades = 0;
  let montoTotal = 0;

  for (const fila of porMes) {
    totalPedidos += fila.cantidadPedidos;
    totalUnidades += fila.unidadesVendidas;
    montoTotal += fila.montoTotal;
  }

  return {
    totalPedidos,
    totalUnidades,
    montoTotal: redondearImporte(montoTotal),
  };
}

/**
 * Construye la respuesta completa del panel de ventas a partir de las series por producto y por mes.
 */
export function construirPanelVentas(
  cooperativaId: number,
  porProducto: readonly VentaPorProducto[],
  porMes: readonly VentaPorMes[],
): PanelVentasRespuesta {
  return {
    cooperativaId,
    resumen: calcularResumenVentas(porMes),
    porProducto,
    porMes,
  };
}

/**
 * Ejecuta la consulta SQL parametrizada (`$1`) de ventas agrupadas por producto.
 */
export async function obtenerVentasPorProductoSql(
  ejecutor: EjecutorConsulta<FilaVentaPorProducto>,
  cooperativaId: number,
): Promise<readonly VentaPorProducto[]> {
  const resultado = await ejecutor.query(CONSULTA_VENTAS_POR_PRODUCTO, [
    cooperativaId,
  ]);
  return resultado.rows;
}

/**
 * Ejecuta la consulta SQL parametrizada (`$1`) de ventas agrupadas por mes (`YYYY-MM`).
 */
export async function obtenerVentasPorMesSql(
  ejecutor: EjecutorConsulta<FilaVentaPorMes>,
  cooperativaId: number,
): Promise<readonly VentaPorMes[]> {
  const resultado = await ejecutor.query(CONSULTA_VENTAS_POR_MES, [
    cooperativaId,
  ]);
  return resultado.rows;
}

/**
 * Calcula el panel de ventas agrupadas por producto y por mes (`YYYY-MM`) desde el repositorio
 * compartido en memoria, filtrando exclusivamente por `cooperativaId` (RF5).
 */
export async function obtenerPanelVentas(
  repositorio: RepositorioVentas,
  cooperativaId: number,
): Promise<PanelVentasRespuesta> {
  const pedidos = await repositorio.listarPedidosPorCooperativa(cooperativaId);

  if (pedidos.length === 0) {
    return construirPanelVentas(cooperativaId, [], []);
  }

  const acumuladoProductos = new Map<
    number,
    { unidadesVendidas: number; montoTotal: number }
  >();
  const acumuladoMeses = new Map<
    string,
    { cantidadPedidos: number; unidadesVendidas: number; montoTotal: number }
  >();

  for (const pedido of pedidos) {
    const mes = pedido.creadoEn.slice(0, 7);
    const registroMes = acumuladoMeses.get(mes) ?? {
      cantidadPedidos: 0,
      unidadesVendidas: 0,
      montoTotal: 0,
    };
    registroMes.cantidadPedidos += 1;

    for (const item of pedido.items) {
      registroMes.unidadesVendidas += item.cantidad;
      registroMes.montoTotal = redondearImporte(
        registroMes.montoTotal + item.subtotal,
      );

      const registroProducto = acumuladoProductos.get(item.productoId) ?? {
        unidadesVendidas: 0,
        montoTotal: 0,
      };
      registroProducto.unidadesVendidas += item.cantidad;
      registroProducto.montoTotal = redondearImporte(
        registroProducto.montoTotal + item.subtotal,
      );
      acumuladoProductos.set(item.productoId, registroProducto);
    }

    acumuladoMeses.set(mes, registroMes);
  }

  const porProducto: VentaPorProducto[] = [];
  for (const [productoId, datos] of acumuladoProductos.entries()) {
    const producto = await repositorio.buscarProductoPorId(productoId);
    porProducto.push({
      productoId,
      nombre: producto ? producto.nombre : `Producto #${productoId}`,
      unidadesVendidas: datos.unidadesVendidas,
      montoTotal: datos.montoTotal,
    });
  }

  porProducto.sort((a, b) => {
    if (b.montoTotal !== a.montoTotal) {
      return b.montoTotal - a.montoTotal;
    }
    return a.nombre.localeCompare(b.nombre, "es");
  });

  const porMes: VentaPorMes[] = Array.from(acumuladoMeses.entries())
    .map(([mes, datos]) => ({
      mes,
      cantidadPedidos: datos.cantidadPedidos,
      unidadesVendidas: datos.unidadesVendidas,
      montoTotal: datos.montoTotal,
    }))
    .sort((a, b) => a.mes.localeCompare(b.mes));

  return construirPanelVentas(cooperativaId, porProducto, porMes);
}
