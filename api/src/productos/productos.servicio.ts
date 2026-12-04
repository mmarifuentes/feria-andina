import type { QueryResult, QueryResultRow } from "pg";

/**
 * Cantidad fija de productos devueltos por página en el listado.
 */
export const LIMITE_PRODUCTOS_POR_PAGINA = 20;

/**
 * Consulta SQL parametrizada para listar los productos de una cooperativa.
 * Selecciona únicamente las columnas requeridas por el frontend y pagina los resultados.
 */
export const CONSULTA_PRODUCTOS_POR_COOPERATIVA = `
  SELECT id, nombre, precio, stock, categoria
  FROM productos
  WHERE cooperativa_id = $1
  ORDER BY nombre ASC
  LIMIT $2 OFFSET $3
`.trim();

/**
 * Representación de un producto tal como la consume el frontend.
 */
export interface ProductoListado extends QueryResultRow {
  readonly id: number;
  readonly nombre: string;
  readonly precio: number;
  readonly stock: number;
  readonly categoria: string;
}

/**
 * Resultado mínimo esperado de una consulta parametrizada a PostgreSQL.
 */
export interface ResultadoConsulta<TFila extends QueryResultRow> {
  readonly rows: readonly TFila[];
}

/**
 * Contrato mínimo de ejecución de consultas SQL compatible con `Pool` y `Client` de `pg`.
 */
export interface EjecutorConsulta<
  TFila extends QueryResultRow = ProductoListado,
> {
  query(
    texto: string,
    valores: (string | number)[],
  ): Promise<Pick<QueryResult<TFila>, "rows"> | ResultadoConsulta<TFila>>;
}

/**
 * Calcula el desplazamiento (`OFFSET`) para una página dada.
 *
 * @param pagina Número de página solicitado (entero mayor o igual a 1).
 * @param limite Cantidad máxima de registros por página.
 * @returns Cantidad de registros a omitir en la consulta SQL.
 */
export function calcularDesplazamiento(
  pagina: number,
  limite: number = LIMITE_PRODUCTOS_POR_PAGINA,
): number {
  return (pagina - 1) * limite;
}

/**
 * Obtiene una página de productos pertenecientes a una cooperativa ordenados por nombre.
 *
 * Ejecuta una consulta 100 % parametrizada (`$1`, `$2`, `$3`) trayendo únicamente
 * las columnas `id`, `nombre`, `precio`, `stock` y `categoria`, paginada de a 20 resultados.
 *
 * @param ejecutor Cliente o pool de PostgreSQL encargado de ejecutar la consulta.
 * @param cooperativaId Identificador numérico entero positivo de la cooperativa (`$1`).
 * @param pagina Número de página a consultar, comenzando en 1 (por defecto `1`).
 * @returns Promesa que resuelve con la lista de productos de la página solicitada.
 * @throws Propaga cualquier error de conexión o ejecución proveniente de PostgreSQL
 *         para que sea gestionado por el middleware de errores sin exponer detalles internos.
 */
export async function listarProductosPorCooperativa(
  ejecutor: EjecutorConsulta,
  cooperativaId: number,
  pagina: number = 1,
): Promise<readonly ProductoListado[]> {
  const desplazamiento = calcularDesplazamiento(pagina, LIMITE_PRODUCTOS_POR_PAGINA);
  const parametros: number[] = [cooperativaId, LIMITE_PRODUCTOS_POR_PAGINA, desplazamiento];

  const resultado = await ejecutor.query(
    CONSULTA_PRODUCTOS_POR_COOPERATIVA,
    parametros,
  );

  return resultado.rows;
}
