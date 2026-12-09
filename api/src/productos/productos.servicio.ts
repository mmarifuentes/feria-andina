import type { QueryResult, QueryResultRow } from "pg";
import { ErrorAplicacion } from "../errores/errorAplicacion.js";
import type { RepositorioFeria } from "../repositorios/feria.repositorio.js";
import type {
  ActualizarProductoEntrada,
  CrearProductoEntrada,
  Producto,
  ProductoEliminadoRespuesta,
} from "../tipos/dominio.tipos.js";

/**
 * Cantidad fija de productos devueltos por página en el listado.
 */
export const LIMITE_PRODUCTOS_POR_PAGINA = 20;

/**
 * Consulta SQL parametrizada para listar los productos activos de una cooperativa.
 * Selecciona únicamente las columnas requeridas y pagina los resultados.
 */
export const CONSULTA_PRODUCTOS_POR_COOPERATIVA = `
  SELECT id, cooperativa_id AS "cooperativaId", nombre, precio, stock, categoria
  FROM productos
  WHERE cooperativa_id = $1 AND activo = TRUE
  ORDER BY nombre ASC
  LIMIT $2 OFFSET $3
`.trim();

/**
 * Consulta SQL parametrizada para crear un producto con stock asociado a una cooperativa.
 */
export const CONSULTA_CREAR_PRODUCTO = `
  INSERT INTO productos (cooperativa_id, nombre, precio, stock, categoria, activo)
  VALUES ($1, $2, $3, $4, $5, TRUE)
  RETURNING id, cooperativa_id AS "cooperativaId", nombre, precio, stock, categoria
`.trim();

/**
 * Consulta SQL parametrizada para modificar un producto activo propio de la cooperativa.
 */
export const CONSULTA_ACTUALIZAR_PRODUCTO = `
  UPDATE productos
  SET nombre = $1, precio = $2, stock = $3, categoria = $4
  WHERE id = $5 AND cooperativa_id = $6 AND activo = TRUE
  RETURNING id, cooperativa_id AS "cooperativaId", nombre, precio, stock, categoria
`.trim();

/**
 * Consulta SQL parametrizada para dar de baja lógica un producto propio de la cooperativa.
 */
export const CONSULTA_ELIMINAR_PRODUCTO = `
  UPDATE productos
  SET activo = FALSE
  WHERE id = $1 AND cooperativa_id = $2 AND activo = TRUE
  RETURNING id
`.trim();

/**
 * Representación de un producto listado tal como la consume el frontend.
 */
export interface ProductoListado extends QueryResultRow {
  readonly id: number;
  readonly cooperativaId?: number;
  readonly nombre: string;
  readonly precio: number;
  readonly stock: number;
  readonly categoria: string;
}

/**
 * Fila devuelta por la consulta SQL de baja lógica de producto.
 */
export interface FilaIdProducto extends QueryResultRow {
  readonly id: number;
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
    valores: readonly (string | number)[],
  ): Promise<Pick<QueryResult<TFila>, "rows"> | ResultadoConsulta<TFila>>;
}

/**
 * Subconjunto del repositorio compartido requerido por el módulo de productos (RF2).
 */
export type RepositorioProductos = Pick<
  RepositorioFeria,
  | "listarProductosActivos"
  | "crearProducto"
  | "actualizarProducto"
  | "eliminarProducto"
>;

/**
 * Calcula el desplazamiento (`OFFSET`) para una página dada.
 */
export function calcularDesplazamiento(
  pagina: number,
  limite: number = LIMITE_PRODUCTOS_POR_PAGINA,
): number {
  return (pagina - 1) * limite;
}

/**
 * Obtiene una página de productos activos pertenecientes a una cooperativa mediante SQL parametrizado.
 */
export async function listarProductosPorCooperativa(
  ejecutor: EjecutorConsulta<ProductoListado>,
  cooperativaId: number,
  pagina: number = 1,
): Promise<readonly ProductoListado[]> {
  const desplazamiento = calcularDesplazamiento(
    pagina,
    LIMITE_PRODUCTOS_POR_PAGINA,
  );
  const parametros: readonly number[] = [
    cooperativaId,
    LIMITE_PRODUCTOS_POR_PAGINA,
    desplazamiento,
  ];

  const resultado = await ejecutor.query(
    CONSULTA_PRODUCTOS_POR_COOPERATIVA,
    parametros,
  );

  return resultado.rows;
}

/**
 * Inserta un producto en PostgreSQL mediante consulta parametrizada (`$1..$5`).
 */
export async function crearProductoSql(
  ejecutor: EjecutorConsulta<Producto & QueryResultRow>,
  cooperativaId: number,
  entrada: CrearProductoEntrada,
): Promise<Producto> {
  const resultado = await ejecutor.query(CONSULTA_CREAR_PRODUCTO, [
    cooperativaId,
    entrada.nombre,
    entrada.precio,
    entrada.stock,
    entrada.categoria,
  ]);

  const fila = resultado.rows[0];
  if (!fila) {
    throw new Error("No se pudo crear el producto en base de datos");
  }
  return fila;
}

/**
 * Actualiza un producto activo perteneciente a la cooperativa mediante SQL parametrizado (`$1..$6`).
 *
 * @throws {ErrorAplicacion} `404` si el producto no existe, está inactivo o pertenece a otra cooperativa.
 */
export async function actualizarProductoSql(
  ejecutor: EjecutorConsulta<Producto & QueryResultRow>,
  id: number,
  cooperativaId: number,
  entrada: ActualizarProductoEntrada,
): Promise<Producto> {
  const resultado = await ejecutor.query(CONSULTA_ACTUALIZAR_PRODUCTO, [
    entrada.nombre,
    entrada.precio,
    entrada.stock,
    entrada.categoria,
    id,
    cooperativaId,
  ]);

  const fila = resultado.rows[0];
  if (!fila) {
    throw new ErrorAplicacion(404, "Producto no encontrado");
  }
  return fila;
}

/**
 * Realiza la baja lógica de un producto propio mediante SQL parametrizado (`$1`, `$2`).
 *
 * @throws {ErrorAplicacion} `404` si el producto no existe, ya fue dado de baja o es de otra cooperativa.
 */
export async function eliminarProductoSql(
  ejecutor: EjecutorConsulta<FilaIdProducto>,
  id: number,
  cooperativaId: number,
): Promise<ProductoEliminadoRespuesta> {
  const resultado = await ejecutor.query(CONSULTA_ELIMINAR_PRODUCTO, [
    id,
    cooperativaId,
  ]);

  const fila = resultado.rows[0];
  if (!fila) {
    throw new ErrorAplicacion(404, "Producto no encontrado");
  }

  return {
    mensaje: "Producto eliminado correctamente",
    id: fila.id,
  };
}

/**
 * Lista los productos activos de una cooperativa desde el repositorio compartido en memoria.
 */
export async function listarProductosDesdeRepositorio(
  repositorio: RepositorioProductos,
  cooperativaId: number,
  pagina: number = 1,
): Promise<readonly Producto[]> {
  return repositorio.listarProductosActivos(
    cooperativaId,
    pagina,
    LIMITE_PRODUCTOS_POR_PAGINA,
  );
}

/**
 * Da de alta un producto en el repositorio compartido asociado a la cooperativa autenticada.
 */
export async function crearProducto(
  repositorio: RepositorioProductos,
  cooperativaId: number,
  entrada: CrearProductoEntrada,
): Promise<Producto> {
  return repositorio.crearProducto(cooperativaId, entrada);
}

/**
 * Modifica un producto propio de la cooperativa en el repositorio compartido.
 *
 * @throws {ErrorAplicacion} `404` si el producto no existe, está inactivo o pertenece a otra cooperativa.
 */
export async function actualizarProducto(
  repositorio: RepositorioProductos,
  id: number,
  cooperativaId: number,
  entrada: ActualizarProductoEntrada,
): Promise<Producto> {
  const actualizado = await repositorio.actualizarProducto(
    id,
    cooperativaId,
    entrada,
  );
  if (!actualizado) {
    throw new ErrorAplicacion(404, "Producto no encontrado");
  }
  return actualizado;
}

/**
 * Da de baja lógica un producto propio de la cooperativa en el repositorio compartido.
 *
 * @throws {ErrorAplicacion} `404` si el producto no existe, ya está dado de baja o pertenece a otra cooperativa.
 */
export async function eliminarProducto(
  repositorio: RepositorioProductos,
  id: number,
  cooperativaId: number,
): Promise<ProductoEliminadoRespuesta> {
  const eliminado = await repositorio.eliminarProducto(id, cooperativaId);
  if (!eliminado) {
    throw new ErrorAplicacion(404, "Producto no encontrado");
  }
  return {
    mensaje: "Producto eliminado correctamente",
    id,
  };
}
