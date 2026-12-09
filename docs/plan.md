# Plan de trabajo · Feria Andina

## Equipo y roles

| Persona | Rol(es) | Herramienta de IA principal |
| --- | --- | --- |
| Mariela Fuentes | Tech lead, Front, Back, QA, DevOps y Bitácora *(pueden repartirse si se suman integrantes en la clase en vivo)* | Antigravity + Gemini |

## Historias de usuario y criterios de aceptación

> **Alcance del MVP:** únicamente los requerimientos funcionales **RF1 a RF5**. Quedan explícitamente fuera de alcance pagos en línea, envíos y notificaciones.

### RF1 · Login simple y roles (`cooperativa` y `comprador`)

- **Historia:** Como usuario (`cooperativa` o `comprador`), quiero iniciar sesión de forma simple con mis credenciales y mi rol asignado, para acceder únicamente a las funcionalidades habilitadas para mi perfil en Feria Andina.
- **Estimación:** `M`
- **Criterios de aceptación:**
  1. Al enviar credenciales válidas al endpoint de login (`POST /api/auth/login`), la API responde `200` con el identificador de usuario, su `rol` (`cooperativa` o `comprador`) y, si corresponde, su `cooperativaId`; ante credenciales inválidas responde `401` y ante campos faltantes responde `400`, siempre con `{ "error": string }`.
  2. Una petición sin sesión autenticada hacia una ruta protegida responde `401`, y una petición autenticada con rol `comprador` hacia un endpoint exclusivo de `cooperativa` (ABM de productos, cambio de estado de pedido o panel de ventas) responde `403`.
  3. En el frontend (`web/`), un test automatizado con Testing Library verifica que al completar el login el estado de Redux guarda el usuario y su `rol`, mostrando solo las secciones habilitadas para ese rol y ocultando los controles del rol contrario.

### RF2 · ABM de productos con stock

- **Historia:** Como cooperativa, quiero crear, modificar y dar de baja productos con su precio y stock disponible, para mantener actualizado mi catálogo visible para los compradores.
- **Estimación:** `M`
- **Criterios de aceptación:**
  1. Al ejecutar `POST /api/productos` autenticado como `cooperativa` con `nombre` no vacío, `precio > 0` y `stock` entero `>= 0`, la API responde `201` con el producto creado asociado a la cooperativa; si faltan campos obligatorios, el precio es `<= 0` o el `stock` es negativo, responde `400` con `{ "error": string }`.
  2. Al ejecutar una modificación (`PUT` o `PATCH /api/productos/:id`) sobre un producto de la cooperativa autenticada, la API responde `200` y las consultas posteriores (`GET /api/productos`) reflejan los nuevos valores; si el producto pertenece a otra cooperativa o no existe, responde `404`.
  3. Al ejecutar `DELETE /api/productos/:id` sobre un producto propio, la API responde `200` o `204` y el producto deja de aparecer en `GET /api/productos` y en la lista renderizada del catálogo en el frontend.

### RF3 · Armado y confirmación de pedido con validación de stock

- **Historia:** Como comprador, quiero armar un pedido seleccionando productos con sus cantidades y confirmarlo, para adquirir los productos disponibles sin superar el stock de cada cooperativa.
- **Estimación:** `L`
- **Criterios de aceptación:**
  1. Al confirmar un pedido mediante `POST /api/pedidos` autenticado como `comprador` con al menos un ítem válido y cantidades menores o iguales al stock disponible, la API responde `201` con el pedido en estado inicial `recibido`, los subtotales y el `total` calculados en servidor, y descuenta exactamente las cantidades solicitadas del stock de cada producto.
  2. Si la cantidad solicitada de al menos uno de los ítems supera el stock disponible, la API responde `409` con `{ "error": string }`, no crea el pedido y mantiene intacto el stock de todos los productos involucrados (sin descuento parcial).
  3. En el frontend (`web/`), los tests de carrito y confirmación verifican que el total calculado coincide con la suma de `precio * cantidad` de los ítems seleccionados y que, ante una respuesta `409` de la API, se renderiza el mensaje de error de stock insuficiente sin vaciar el pedido en armado.

### RF4 · Cambio de estado del pedido por cooperativa

- **Historia:** Como cooperativa, quiero cambiar el estado de mis pedidos siguiendo el flujo `recibido` -> `preparado` -> `entregado`, para registrar el avance real de preparación y entrega de cada pedido propio.
- **Estimación:** `M`
- **Criterios de aceptación:**
  1. Al invocar `PATCH /api/pedidos/:id/estado` autenticado como la cooperativa dueña del pedido, las transiciones `recibido` -> `preparado` y `preparado` -> `entregado` responden `200` devolviendo el pedido con el nuevo estado persistido.
  2. Si se solicita una transición fuera de secuencia (por ejemplo `recibido` -> `entregado`, `preparado` -> `recibido` o cualquier cambio desde `entregado`), la API responde `409` con `{ "error": string }` y conserva el estado previo sin modificarlo.
  3. Si una cooperativa intenta consultar o cambiar el estado de un pedido perteneciente a otra cooperativa (o de un `id` inexistente), la API responde `404` con `{ "error": string }` sin alterar el pedido ni revelar su existencia.

### RF5 · Panel con ventas por producto y por mes

- **Historia:** Como cooperativa, quiero visualizar un panel con las ventas agrupadas por producto y por mes, para conocer las unidades vendidas y los montos acumulados de mi cooperativa en cada período.
- **Estimación:** `M`
- **Criterios de aceptación:**
  1. Al consultar el endpoint de ventas autenticado como `cooperativa`, la API responde `200` con los totales agrupados por producto (`productoId`, nombre, unidades vendidas y monto total) y por mes (`YYYY-MM`, unidades y monto total), incluyendo exclusivamente pedidos de esa cooperativa.
  2. Cuando la cooperativa no registra pedidos, el endpoint responde `200` con arreglos vacíos (`[]`) y totales en `0`; cuando la consulta proviene de un usuario con rol `comprador` responde `403`, y sin autenticación responde `401`.
  3. En el frontend (`web/`), los tests de componente verifican que el panel renderiza las métricas por producto y por mes recibidas de la API y muestra un mensaje explícito de sin ventas cuando las colecciones vienen vacías.

## Backlog priorizado

| # | Historia (link al issue) | Estimación | Responsable | Sprint |
| --- | --- | --- | --- | --- |
| 1 | RF1 · Login simple y roles (`cooperativa` y `comprador`) — `<pendiente link issue>` | M | Mariela Fuentes | Sprint 1 |
| 2 | RF2 · ABM de productos con stock — `<pendiente link issue>` | M | Mariela Fuentes | Sprint 1 |
| 3 | RF3 · Armado y confirmación de pedido con validación de stock (`409`) — `<pendiente link issue>` | L | Mariela Fuentes | Sprint 1 |
| 4 | RF4 · Cambio de estado del pedido (`recibido` -> `preparado` -> `entregado`, `404` si es de otra cooperativa) — `<pendiente link issue>` | M | Mariela Fuentes | Sprint 2 |
| 5 | RF5 · Panel con ventas por producto y por mes — `<pendiente link issue>` | M | Mariela Fuentes | Sprint 2 |

## Sprints

- Sprint 1 (del 01/12/2026 al 03/12/2026): Base de API, autenticación por rol (RF1), ABM de productos (RF2) y creación de pedidos con validación de stock (RF3).
- Sprint 2 (del 03/12/2026 al 04/12/2026 23:59): Gestión de estados de pedido (RF4), panel de ventas por producto y por mes (RF5), frontend responsive, tests de integración, CI en verde, demo técnica (18 a 20 h) y entrega final.

## Acuerdos del equipo

- Ramas: `feature/<issue>-<nombre>` (o `feat/integrador-m6` para la integración del MVP)
- Todo PR tiene al menos una revisión (humana y/o asistida con `/describir-pr`)
- Nadie mergea con el pipeline en rojo
- Reunión de seguimiento / Demo técnica: viernes 04/12/2026 de 18:00 a 20:00 h

## Riesgos y cómo los manejamos

| Riesgo | Qué hacemos si pasa |
| --- | --- |
| Desalineación entre el contrato OpenAPI (`docs/openapi.yaml`) y los tipos o llamadas del frontend (`web/`) | Actualizamos primero `docs/openapi.yaml` ante cualquier cambio de ruta, payload o código HTTP, sincronizamos las interfaces TypeScript compartidas y validamos el contrato con tests de integración (Supertest) y `npm run check` en `api/` y `web/`. |
| Generación de código por IA con `any`, `@ts-ignore` o funcionalidades fuera del alcance del MVP (pagos en línea, envíos o notificaciones) | Revisamos cada diff contra `AGENTS.md` y contra los criterios de aceptación de RF1–RF5 antes de commitear, ejecutamos `npx tsc --noEmit` en modo estricto y descartamos cualquier código o dependencia no solicitada. |
| Fallo del pipeline de CI (`.github/workflows/ci.yml`) antes de la demo técnica | Corremos localmente `npm run check` (`typecheck` + `vitest run`) en `api/` y `web/` antes de cada push; si falla en GitHub Actions, congelamos merges de features nuevas y priorizamos el fix en un commit mínimo hasta recuperar el estado verde. |
| Problemas en vivo durante la demostración (fallo de entorno, red o datos inconsistentes) | Preparamos un guion de demo probado con datos semilla reproducibles y ejecución local en memoria sin depender de servicios externos, y contamos con capturas/grabación corta de respaldo del flujo completo RF1–RF5 y del CI en verde. |
