# Changelog

Todos los cambios relevantes de **Feria Andina** se documentan en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

## [1.2.0] - 2026-12-04

### Added

- **Planificación y contrato integral del MVP (RF1–RF5):**
  - Plan de trabajo del equipo, historias de usuario con criterios verificables, backlog priorizado, sprints y matriz de riesgos en `docs/plan.md`.
  - Contrato OpenAPI `3.1.0` versión `2.0.0` en `docs/openapi.yaml` con las 9 rutas del MVP (`POST /api/auth/login`, `GET`/`POST`/`PUT`/`DELETE /api/productos`, `POST`/`GET /api/pedidos`, `PATCH /api/pedidos/:id/estado` y `GET /api/ventas`), sus esquemas y códigos HTTP (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`).
- **Backend completo en `api/` (RF1 a RF5):**
  - Autenticación simple por rol (`POST /api/auth/login`) en `api/src/auth/` con cuentas de prueba para cooperativa `1` («Manos de la Quebrada»), cooperativa `2` («Sabores de los Valles») y comprador.
  - ABM completo de productos con baja lógica (`POST`, `PUT` y `DELETE /api/productos/:id`) y consultas SQL parametrizadas exportadas en `api/src/productos/productos.servicio.ts`.
  - Gestión de pedidos de cooperativa (`GET /api/pedidos` con filtro por estado y `PATCH /api/pedidos/:id/estado` con transición estricta `recibido -> preparado -> entregado`).
  - Panel de ventas por producto y por mes `YYYY-MM` (`GET /api/ventas`) con consultas SQL parametrizadas `CONSULTA_VENTAS_POR_PRODUCTO` y `CONSULTA_VENTAS_POR_MES` en `api/src/ventas/`.
  - Repositorio compartido en memoria con datos semilla (`api/src/repositorios/feria.repositorio.ts`, `datosSemilla.ts`), punto de entrada HTTP en puerto `3001` (`api/src/index.ts`), CORS local para `http://localhost:5173` (`api/src/middlewares/cors.ts`), scripts `dev` y `build` en `api/package.json` y suite ampliada a 40 tests en Vitest + Supertest.
- **Interfaz web completa y mobile-first en `web/` (RF1 a RF5):**
  - Servidor de desarrollo con Vite (`web/vite.config.ts`, `web/index.html`, `web/src/main.tsx`, scripts `dev` y `build`) y cliente HTTP tipado en `web/src/api/cliente.ts`.
  - Pantalla de acceso (`web/src/auth/PantallaAcceso.tsx`, `authSlice.ts`) con accesos rápidos de prueba y separación estricta de vistas por rol en `web/src/App.tsx`.
  - Vista Comprador (`web/src/comprador/VistaComprador.tsx`) con selector de cooperativa, stock en tiempo real, carrito con descuento mayorista del 10 % desde 10 unidades y manejo de error `409` sin vaciar el carrito.
  - Vista Cooperativa (`web/src/cooperativa/VistaCooperativa.tsx`) con pestañas **Mis Productos**, **Pedidos** y **Panel de Ventas** (`GestionProductos.tsx`, `GestionPedidos.tsx`, `PanelVentas.tsx`), sistema de diseño andino en `web/src/globales.css` y CSS Modules responsivos desde `375px`.
  - Suite de frontend ampliada a 54 tests con Vitest + Testing Library cubriendo login por rol, `409` en carrito, transiciones de pedido y panel de ventas (incluido estado vacío).

### Changed

- **Unificación de dominio en `api/` y `docs/openapi.yaml`:**
  - Unificación de `EstadoPedido` a `"recibido" | "preparado" | "entregado"` y de `cooperativaId`/`productoId` a enteros positivos consistentes (`1`, `2`, ...).
  - Actualización integral de `README.md` con guía de ejecución local, credenciales de prueba, estructura real del repositorio y sección de próximos pasos fuera del alcance del MVP.

### Security

- **Control de acceso por rol y aislamiento multi-cooperativa (`401`, `403`, `404`):**
  - Middleware de autenticación y autorización en `api/src/middlewares/autenticacion.ts` validando `x-usuario-rol` y `x-cooperativa-id` (`401` sin sesión válida, `403` ante rol no autorizado y `404` cruzado al intentar operar sobre productos o pedidos de otra cooperativa sin exponer su existencia).
  - Ampliación de `CodigoErrorHttp` en `api/src/errores/errorAplicacion.ts` para incluir `403`.

## [1.1.0] - 2026-12-04

### Added

- **Catálogo de productos (`api/` y `web/`):**
  - Endpoint `GET /api/productos` con consulta SQL parametrizada por `cooperativaId` y paginación (`pagina`, 20 ítems por página ordenados por `nombre ASC`), más tests de integración con Vitest y Supertest (`api/src/productos/`).
  - Interfaz de catálogo en React 19, Redux Toolkit y CSS Modules (`web/src/catalogo/Catalogo.tsx`, `TarjetaProducto.tsx`, `catalogoSlice.ts`, `store.ts`, `hooks.ts`) con tests en Vitest + Testing Library + `jsdom` (`TarjetaProducto.test.tsx`).
- **Carrito y cálculo de totales (`web/`):**
  - Función pura `calcularTotal` en `web/src/carrito/calcularTotal.ts` con cálculo de descuento mayorista y cobertura de casos borde en `web/src/carrito/calcularTotal.test.ts`.
- **Creación de pedidos (`api/`):**
  - Endpoint `POST /api/pedidos` montado bajo `/api` en `api/src/aplicacion.ts`, con arquitectura por capas (`rutas`, `controladores`, `servicios`, `validaciones`, `repositorios`, `tipos`, `errores`, `middlewares`), congelamiento de precios unitarios, descuento atómico de stock en repositorio en memoria y tests de integración (`api/src/rutas/pedidos.rutas.test.ts`).
- **Documentación y automatización del ciclo de desarrollo:**
  - Contrato REST de pedidos (`docs/api-pedidos.md`), especificación OpenAPI `3.1.0` (`docs/openapi.yaml`), guía principal del proyecto (`README.md`) y bitácoras/comparativa de módulos (`docs/comparativa-m1.md`, `docs/bitacora-m2.md`, `docs/bitacora-m3.md`, `docs/bitacora-m4.md`).
  - Biblioteca de skills personalizados para IA en `.agents/skills/`: `debug-error`, `nuevo-endpoint`, `refactor-seguro` y `describir-pr`.
  - Scripts de verificación unificados (`typecheck`, `test` y `check`) y dependencia `@vitest/coverage-v8` en `api/package.json` y `web/package.json`.

### Changed

- **Refactorización interna en `api/` (compatible hacia atrás):**
  - Extracción de funciones puras de validación, redondeo y cálculo (`validarProductoParaPedido`, `construirItemPedido`, `calcularTotalPedido`, `redondearImporte`) en `api/src/servicios/pedidos.servicio.ts`.
  - Extracción de funciones de clonado defensivo (`clonarPedido`, `clonarItems`) y constantes para la generación secuencial de IDs (`ped-001`) en `api/src/repositorios/pedidos.repositorio.ts`.
- **Unificación de la aplicación Express y manejo de errores:**
  - Integración de los routers de productos y pedidos bajo `/api` en `api/src/aplicacion.ts` con respuestas de error consistentes `{ "error": string }` a través de `manejadorErrores` y `ErrorAplicacion`.
- **Documentación y reglas del repositorio:**
  - Actualización de `AGENTS.md`, `.github/copilot-instructions.md` y `README.md` reflejando Node.js 24, los scripts `npm run check` y la ejecución de tests en memoria sin requerir `.env` ni base de datos externa.

### Security

- **Control de acceso por cooperativa en `POST /api/pedidos` (OWASP A01:2025 – Broken Access Control):**
  - Validación obligatoria de la cabecera `x-cooperativa-id` en `api/src/controladores/pedidos.controlador.ts`: responde `401 Autenticación requerida` cuando falta o está vacía, y `404 Cooperativa no encontrada` sin descontar stock cuando no coincide con `cooperativaId` del cuerpo.
  - Incorporación del código HTTP `401` en `CodigoErrorHttp` (`api/src/errores/errorAplicacion.ts`) y pruebas de seguridad dedicadas en `api/src/rutas/pedidos.rutas.test.ts`.
- **Protección contra inyección SQL y exposición de errores internos:**
  - Uso exclusivo de consultas parametrizadas (`$1`, `$2`, `$3`) en `api/src/productos/productos.servicio.ts` y respuestas genéricas `500 Error interno del servidor` en `api/src/middlewares/manejadorErrores.ts` para evitar filtrar detalles de PostgreSQL.
