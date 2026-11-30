# API de Pedidos · Feria Andina

## Modelo de datos (MVP · Pedidos de cooperativas)

### Interfaces y tipos en TypeScript

```ts
/**
 * Estados posibles en el ciclo de vida de un pedido.
 * Todo pedido nuevo se crea siempre en estado "pendiente".
 */
export type EstadoPedido =
  | "pendiente"
  | "preparado"
  | "entregado"
  | "cancelado";

/**
 * Transiciones válidas de estado para mantener la consistencia del flujo.
 * "entregado" y "cancelado" son estados finales.
 */
export const TRANSICIONES_ESTADO_PEDIDO: Readonly<
  Record<EstadoPedido, readonly EstadoPedido[]>
> = {
  pendiente: ["preparado", "cancelado"],
  preparado: ["entregado", "cancelado"],
  entregado: [],
  cancelado: [],
};

/**
 * Cooperativa productora registrada en Feria Andina.
 */
export interface Cooperativa {
  readonly id: string;
  nombre: string;
  readonly creadaEn: string; // Fecha en formato ISO 8601
}

/**
 * Producto ofrecido por una cooperativa específica.
 */
export interface Producto {
  readonly id: string;
  readonly cooperativaId: string;
  nombre: string;
  /** Precio unitario expresado en pesos (>= 0). */
  precioUnitario: number;
  /** Cantidad disponible en inventario (entero >= 0). */
  stockDisponible: number;
}

/**
 * Línea individual dentro de un pedido.
 * Congela el precio unitario del producto al momento de crear el pedido.
 */
export interface ItemPedido {
  readonly productoId: string;
  /** Cantidad solicitada (entero >= 1). */
  cantidad: number;
  /** Precio unitario en pesos vigente al crear el pedido (>= 0). */
  precioUnitario: number;
  /** Resultado de cantidad * precioUnitario (en pesos). */
  subtotal: number;
}

/**
 * Pedido realizado a una única cooperativa.
 */
export interface Pedido {
  readonly id: string;
  readonly cooperativaId: string;
  estado: EstadoPedido;
  /** Debe contener al menos un ítem y todos deben pertenecer a cooperativaId. */
  items: readonly ItemPedido[];
  /** Suma de los subtotales de todos los ítems, en pesos. */
  total: number;
  readonly creadoEn: string; // Fecha en formato ISO 8601
  actualizadoEn: string; // Fecha en formato ISO 8601
}
```

### Relaciones e invariantes de negocio

- **Cooperativa `1 — N` Producto (`Producto.cooperativaId → Cooperativa.id`):** cada cooperativa administra su propio catálogo; un producto pertenece siempre a una única cooperativa.
- **Cooperativa `1 — N` Pedido (`Pedido.cooperativaId → Cooperativa.id`):** cada pedido corresponde a una única cooperativa.
- **Pedido `1 — N` ItemPedido (composición embebida):** los ítems existen solo dentro de un pedido (`Pedido.items`, mínimo 1 ítem).
- **ItemPedido `N — 1` Producto (`ItemPedido.productoId → Producto.id`):** cada ítem referencia un producto existente y guarda una copia de `precioUnitario` para que cambios futuros de precio en el catálogo no alteren pedidos ya creados.

#### Reglas a validar en el servicio de pedidos

1. **Misma cooperativa:** para todo ítem de un pedido, el `cooperativaId` del `Producto` referenciado debe coincidir con `Pedido.cooperativaId`.
2. **Stock e importes válidos:** `stockDisponible` debe ser un entero `>= 0` (`Number.isInteger` y `>= 0`), `precioUnitario >= 0`, y cada ítem debe tener `cantidad` entera `>= 1` sin superar el `stockDisponible` al momento de confirmar el pedido.
3. **Ciclo de estados:** todo pedido inicia en `"pendiente"` y solo puede avanzar según `TRANSICIONES_ESTADO_PEDIDO` (al pasar a `"cancelado"` desde `"pendiente"` o `"preparado"`, corresponde reponer el stock reservado).

---

## Contrato REST (MVP · Pedidos)

Base path: `/api` · Formato de intercambio: `application/json` · Errores unificados con forma `{ "error": string }`.

### Resumen de endpoints

| Acción | Método | Ruta | Body requerido | Éxito | Errores posibles |
| :--- | :---: | :--- | :--- | :---: | :--- |
| Crear pedido | `POST` | `/api/pedidos` | `{ cooperativaId, items: [{ productoId, cantidad }] }` | `201 Created` | `400`, `404`, `409` |
| Consultar pedido por ID | `GET` | `/api/pedidos/:id` | No aplica | `200 OK` | `400`, `404` |
| Cambiar estado de pedido | `PATCH` | `/api/pedidos/:id/estado` | `{ estado }` | `200 OK` | `400`, `404`, `409` |

---

### 1. Crear un pedido · `POST /api/pedidos`

Crea un pedido en estado inicial `"pendiente"`, congela el `precioUnitario` vigente de cada producto, calcula subtotales/total en servidor y descuenta el stock disponible.

**Body de ejemplo**

```json
{
  "cooperativaId": "coop-001",
  "items": [
    { "productoId": "prod-001", "cantidad": 2 },
    { "productoId": "prod-002", "cantidad": 1 }
  ]
}
```

**Respuesta exitosa · `201 Created`**

```json
{
  "id": "ped-001",
  "cooperativaId": "coop-001",
  "estado": "pendiente",
  "items": [
    {
      "productoId": "prod-001",
      "cantidad": 2,
      "precioUnitario": 1500,
      "subtotal": 3000
    },
    {
      "productoId": "prod-002",
      "cantidad": 1,
      "precioUnitario": 2200,
      "subtotal": 2200
    }
  ],
  "total": 5200,
  "creadoEn": "2026-11-30T17:00:00.000Z",
  "actualizadoEn": "2026-11-30T17:00:00.000Z"
}
```

**Errores posibles**

- **`400 Bad Request`** (body inválido, `items` vacío, `cantidad` no entera o `< 1`, `productoId` repetido, o producto perteneciente a otra cooperativa):
  ```json
  { "error": "El pedido debe incluir una cooperativa y al menos un ítem con cantidad entera mayor o igual a 1" }
  ```
  ```json
  { "error": "Todos los productos deben pertenecer a la cooperativa del pedido" }
  ```
- **`404 Not Found`** (cooperativa o algún producto inexistente):
  ```json
  { "error": "Cooperativa no encontrada" }
  ```
  ```json
  { "error": "Producto no encontrado" }
  ```
- **`409 Conflict`** (la cantidad solicitada supera `stockDisponible`):
  ```json
  { "error": "Stock insuficiente para el producto solicitado" }
  ```

---

### 2. Consultar un pedido por ID · `GET /api/pedidos/:id`

Devuelve el detalle completo de un pedido existente. No recibe body.

**Respuesta exitosa · `200 OK`**

```json
{
  "id": "ped-001",
  "cooperativaId": "coop-001",
  "estado": "pendiente",
  "items": [
    {
      "productoId": "prod-001",
      "cantidad": 2,
      "precioUnitario": 1500,
      "subtotal": 3000
    }
  ],
  "total": 3000,
  "creadoEn": "2026-11-30T17:00:00.000Z",
  "actualizadoEn": "2026-11-30T17:00:00.000Z"
}
```

**Errores posibles**

- **`400 Bad Request`** (parámetro `id` vacío o solo espacios):
  ```json
  { "error": "El identificador del pedido es obligatorio" }
  ```
- **`404 Not Found`**:
  ```json
  { "error": "Pedido no encontrado" }
  ```

---

### 3. Cambiar el estado de un pedido · `PATCH /api/pedidos/:id/estado`

Actualiza el estado del pedido validando `TRANSICIONES_ESTADO_PEDIDO`. Si pasa a `"cancelado"` desde `"pendiente"` o `"preparado"`, repone el stock de los ítems.

**Body de ejemplo**

```json
{
  "estado": "preparado"
}
```

**Respuesta exitosa · `200 OK`**

```json
{
  "id": "ped-001",
  "cooperativaId": "coop-001",
  "estado": "preparado",
  "items": [
    {
      "productoId": "prod-001",
      "cantidad": 2,
      "precioUnitario": 1500,
      "subtotal": 3000
    }
  ],
  "total": 3000,
  "creadoEn": "2026-11-30T17:00:00.000Z",
  "actualizadoEn": "2026-11-30T17:15:00.000Z"
}
```

**Errores posibles**

- **`400 Bad Request`** (campo `estado` faltante o valor fuera de `EstadoPedido`):
  ```json
  { "error": "Estado de pedido inválido" }
  ```
- **`404 Not Found`**:
  ```json
  { "error": "Pedido no encontrado" }
  ```
- **`409 Conflict`** (transición no permitida por `TRANSICIONES_ESTADO_PEDIDO`, por ejemplo `"entregado"` → `"cancelado"` o `"pendiente"` → `"entregado"`):
  ```json
  { "error": "Transición de estado no permitida" }
  ```

---

## Arquitectura y estructura de carpetas (`api/src/`)

### Árbol de directorios

```text
api/src/
├── aplicacion.ts
├── servidor.ts
├── tipos/
│   └── pedidos.tipos.ts
├── errores/
│   └── errorAplicacion.ts
├── middlewares/
│   └── manejadorErrores.ts
├── repositorios/
│   └── pedidos.repositorio.ts
├── validaciones/
│   ├── pedidos.validaciones.ts
│   └── pedidos.validaciones.test.ts
├── servicios/
│   ├── pedidos.servicio.ts
│   └── pedidos.servicio.test.ts
├── controladores/
│   └── pedidos.controlador.ts
└── rutas/
    ├── pedidos.rutas.ts
    └── pedidos.rutas.test.ts
```

### Responsabilidad de cada carpeta y archivo

- **`aplicacion.ts`**: Crea y configura la instancia de Express (`express.json()`, montaje de rutas en `/api` y middleware de errores), exportándola sin abrir puerto para facilitar los tests.
- **`servidor.ts`**: Punto de entrada que inicia el servidor HTTP escuchando en el puerto configurado.
- **`tipos/`**: Concentra las definiciones de tipos e interfaces del dominio y los DTOs de entrada/salida.
  - **`pedidos.tipos.ts`**: Define `EstadoPedido`, `TRANSICIONES_ESTADO_PEDIDO`, `Cooperativa`, `Producto`, `ItemPedido`, `Pedido` y los tipos de entrada para crear pedidos y cambiar su estado.
- **`errores/`**: Centraliza los errores tipados de la aplicación.
  - **`errorAplicacion.ts`**: Define la clase `ErrorAplicacion` con código HTTP (`400`, `404`, `409`) y mensaje en español para desacoplar la lógica de negocio de Express.
- **`middlewares/`**: Contiene middlewares transversales de Express.
  - **`manejadorErrores.ts`**: Intercepta errores de la aplicación y devuelve siempre el formato `{ "error": string }` con el código HTTP correspondiente.
- **`repositorios/`**: Encapsula el acceso a datos del MVP.
  - **`pedidos.repositorio.ts`**: Implementa el almacenamiento en memoria de cooperativas, productos y pedidos tras una interfaz simple, fácil de reemplazar luego por una base de datos.
- **`validaciones/`**: Agrupa validadores puros de entrada sin dependencias externas.
  - **`pedidos.validaciones.ts`**: Valida payloads de `POST /api/pedidos` y `PATCH /api/pedidos/:id/estado` (`cooperativaId`, `items` no vacío, cantidades enteras `>= 1`, ítems duplicados y valores válidos de `EstadoPedido`).
  - **`pedidos.validaciones.test.ts`**: Tests unitarios en Vitest para entradas válidas e inválidas.
- **`servicios/`**: Contiene la lógica y las reglas de negocio del dominio.
  - **`pedidos.servicio.ts`**: Resuelve creación, consulta por ID y cambio de estado verificando pertenencia a la cooperativa, congelamiento de `precioUnitario`, cálculo de subtotales/total, descuento/reposición de stock y `TRANSICIONES_ESTADO_PEDIDO`.
  - **`pedidos.servicio.test.ts`**: Tests unitarios en Vitest sobre todos los flujos felices y errores de negocio (`400`, `404`, `409`).
- **`controladores/`**: Conecta la capa HTTP de Express con la capa de servicios.
  - **`pedidos.controlador.ts`**: Extrae parámetros y body de la petición, invoca validaciones y servicio, y envía la respuesta JSON con el código HTTP del contrato (`201` / `200`).
- **`rutas/`**: Declara los endpoints REST y sus pruebas de integración.
  - **`pedidos.rutas.ts`**: Registra `POST /pedidos`, `GET /pedidos/:id` y `PATCH /pedidos/:id/estado` en un `Router` de Express.
  - **`pedidos.rutas.test.ts`**: Tests de integración en Vitest contra `aplicacion.ts` verificando el contrato completo (rutas, códigos HTTP y JSON de éxito/error).

---

## Matriz de validaciones y manejo de errores

Criterio de capas:
- **`validaciones/pedidos.validaciones.ts`**: valida forma, tipos, rangos e integridad estructural del payload sin consultar el repositorio.
- **`servicios/pedidos.servicio.ts`**: valida existencia de entidades y reglas de negocio contra el estado actual del repositorio.
- **`middlewares/manejadorErrores.ts`**: captura cada `ErrorAplicacion` (y JSON mal formado como `400`) y responde siempre con `{ "error": string }`.

| Endpoint | Regla / caso borde | Capa | HTTP | Respuesta `{ "error": string }` |
| :--- | :--- | :--- | :---: | :--- |
| `POST /api/pedidos` | Body ausente, no es objeto JSON válido o mal formado | `middlewares/manejadorErrores.ts` / `validaciones/pedidos.validaciones.ts` | `400` | `{ "error": "Cuerpo de la petición inválido" }` |
| `POST /api/pedidos` | `cooperativaId` faltante, no es string o está vacío | `validaciones/pedidos.validaciones.ts` | `400` | `{ "error": "La cooperativa es obligatoria" }` |
| `POST /api/pedidos` | `items` faltante, no es array o lista vacía (`length === 0`) | `validaciones/pedidos.validaciones.ts` | `400` | `{ "error": "El pedido debe incluir al menos un ítem" }` |
| `POST /api/pedidos` | Algún ítem no tiene `productoId` string no vacío | `validaciones/pedidos.validaciones.ts` | `400` | `{ "error": "Cada ítem debe incluir un productoId válido" }` |
| `POST /api/pedidos` | Algún ítem tiene `cantidad <= 0`, `NaN` o no entera | `validaciones/pedidos.validaciones.ts` | `400` | `{ "error": "La cantidad de cada ítem debe ser un entero mayor o igual a 1" }` |
| `POST /api/pedidos` | Ítem duplicado (`productoId` repetido en `items`) | `validaciones/pedidos.validaciones.ts` | `400` | `{ "error": "No se permiten productos duplicados en el mismo pedido" }` |
| `POST /api/pedidos` | `cooperativaId` no existe en el repositorio | `servicios/pedidos.servicio.ts` | `404` | `{ "error": "Cooperativa no encontrada" }` |
| `POST /api/pedidos` | Algún `productoId` no existe en el repositorio | `servicios/pedidos.servicio.ts` | `404` | `{ "error": "Producto no encontrado" }` |
| `POST /api/pedidos` | Algún producto pertenece a otra cooperativa (`producto.cooperativaId !== cooperativaId`) | `servicios/pedidos.servicio.ts` | `400` | `{ "error": "Todos los productos deben pertenecer a la cooperativa del pedido" }` |
| `POST /api/pedidos` | Stock insuficiente (`item.cantidad > producto.stockDisponible`) | `servicios/pedidos.servicio.ts` | `409` | `{ "error": "Stock insuficiente para el producto solicitado" }` |
| `GET /api/pedidos/:id` | Parámetro `id` vacío o solo espacios | `validaciones/pedidos.validaciones.ts` | `400` | `{ "error": "El identificador del pedido es obligatorio" }` |
| `GET /api/pedidos/:id` | No existe un pedido con el `id` indicado | `servicios/pedidos.servicio.ts` | `404` | `{ "error": "Pedido no encontrado" }` |
| `PATCH /api/pedidos/:id/estado` | Parámetro `id` vacío o solo espacios | `validaciones/pedidos.validaciones.ts` | `400` | `{ "error": "El identificador del pedido es obligatorio" }` |
| `PATCH /api/pedidos/:id/estado` | Body inválido o `estado` faltante / fuera de `EstadoPedido` | `validaciones/pedidos.validaciones.ts` | `400` | `{ "error": "Estado de pedido inválido" }` |
| `PATCH /api/pedidos/:id/estado` | No existe un pedido con el `id` indicado | `servicios/pedidos.servicio.ts` | `404` | `{ "error": "Pedido no encontrado" }` |
| `PATCH /api/pedidos/:id/estado` | Transición no permitida por `TRANSICIONES_ESTADO_PEDIDO` (incluye reintentos desde `"entregado"` o `"cancelado"`, o saltos como `"pendiente"` → `"entregado"`) | `servicios/pedidos.servicio.ts` | `409` | `{ "error": "Transición de estado no permitida" }` |

### Notas de consistencia atómica en `servicios/pedidos.servicio.ts`

- **Creación (`POST /api/pedidos`):** se validan existencia, pertenencia a la cooperativa y stock de **todos** los ítems antes de descontar inventario o persistir el pedido, evitando descuentos parciales si falla un ítem posterior.
- **Cancelación (`PATCH /api/pedidos/:id/estado` → `"cancelado"`):** solo al confirmar que la transición es válida (desde `"pendiente"` o `"preparado"`) se repone el stock de cada ítem y se actualiza `actualizadoEn`.
