# Changelog

Todos los cambios relevantes de **Feria Andina** se documentan en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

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
