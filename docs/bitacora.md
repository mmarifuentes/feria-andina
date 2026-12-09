# Bitácora de uso de IA · Feria Andina

Registro de decisiones técnicas relevantes tomadas con apoyo de IA durante la construcción del MVP (RF1 a RF5).

---

## 2026-12-04 · Unificación de `EstadoPedido` e IDs numéricos en OpenAPI y backend (#RF3-RF4)
- **Quién:** Maria 
- **Herramienta:** Antigravity
- **Prompt (resumido o link a la skill):** Diseño de endpoints faltantes de RF1 a RF5 a partir de `docs/plan.md` y `docs/openapi.yaml`, apoyado en [`.agents/skills/nuevo-endpoint/SKILL.md`](../.agents/skills/nuevo-endpoint/SKILL.md).
- **Qué propuso la IA:** Propuso los 7 endpoints faltantes (`POST /api/auth/login`, ABM de productos, `GET /api/pedidos`, `PATCH /api/pedidos/:id/estado` y `GET /api/ventas`) y señaló antes de codificar dos inconsistencias heredadas del código inicial: `EstadoPedido` tenía `"pendiente" | "cancelado"` (en lugar de `recibido -> preparado -> entregado`) y `cooperativaId` mezclaba `string` en pedidos con `number` en productos.
- **Decisión:** `🟡 ajustado`
- **Por qué:** Mantener dos convenciones distintas entre `productos` y `pedidos` rompía la integración entre frontend, repositorio compartido y contrato OpenAPI. Se decidió unificar `EstadoPedido` estrictamente a `"recibido" | "preparado" | "entregado"`, usar `cooperativaId` y `productoId` numéricos consistentes (`1` y `2`) y autenticar rutas protegidas con `x-usuario-rol` y `x-cooperativa-id`.
- **Cómo lo verificamos:** Validación de las 27 referencias `$ref` internas en `docs/openapi.yaml`, `npx tsc --noEmit` en `api/` con 0 errores y `npm run check` (`40/40` tests en verde, incluyendo transiciones válidas `200`, saltos inválidos `409` y aislamiento cruzado `404` entre cooperativa 1 y 2).

---

## 2026-12-04 · Consultas SQL parametrizadas del panel de ventas y baja lógica de productos (#RF2-RF5)
- **Quién:** Maria
- **Herramienta:** Antigravity
- **Prompt (resumido o link a la skill):** Diseño de `GET /api/ventas` con SQL parametrizado para PostgreSQL por producto y por mes `YYYY-MM`, y baja de productos en `DELETE /api/productos/:id` ([`.agents/skills/nuevo-endpoint/SKILL.md`](../.agents/skills/nuevo-endpoint/SKILL.md)).
- **Qué propuso la IA:** Exportar dos consultas SQL 100 % parametrizadas (`$1 = cooperativaId`) en `api/src/ventas/ventas.servicio.ts` (`CONSULTA_VENTAS_POR_PRODUCTO` y `CONSULTA_VENTAS_POR_MES` usando `DATE_TRUNC('month', p.creado_en)` y `TO_CHAR(..., 'YYYY-MM')`), e implementar `DELETE /api/productos/:id` como baja lógica (`activo = FALSE`) filtrada en `GET /api/productos`.
- **Decisión:** `🟢 aceptado`
- **Por qué:** Previene inyección SQL, permite tipar cada consulta sin `any`, respeta el orden cronológico en PostgreSQL y evita que dar de baja un producto del catálogo destruya o deje huérfanos los totales históricos del panel de ventas (RF5).
- **Cómo lo verificamos:** Tests unitarios con `EjecutorConsulta` mockeado verificando las consultas y los argumentos `[$1]`, más tests de integración HTTP en `api/src/ventas/ventas.rutas.test.ts` comprobando que tras `DELETE /api/productos/12` el producto desaparece del catálogo pero conserva su facturación y nombre en `GET /api/ventas`.

---

## 2026-12-04 · Descarte de dependencias nuevas y funcionalidades fuera del MVP (#RF1-RF5)
- **Quién:** Maria
- **Herramienta:** Antigravity 
- **Prompt (resumido o link a la skill):** Revisión de historias RF1–RF5 (`docs/plan.md`) y configuración de scripts `dev` y `build` en `api/` y `web/` respetando `AGENTS.md`.
- **Qué propuso la IA:** Se evaluó agregar paquetes adicionales (`@vitejs/plugin-react` en `web/` o ejecutores TypeScript externos en `api/`) y se revisó no incluir extensiones comunes de e-commerce fuera del brief (pagos en línea, envíos con seguimiento o notificaciones).
- **Decisión:** `🔴 descartado`
- **Por qué:** `AGENTS.md` prohíbe instalar dependencias nuevas sin confirmación y el brief acota el MVP estrictamente a RF1–RF5. Además, se comprobó que `vite` `8.4.0` ya estaba instalado en `web/node_modules` con soporte nativo de JSX automático vía Oxc (`web/vite.config.ts`), y que `api/` compila limpio con `tsc --outDir dist --rootDir src` sin dependencias extra.
- **Cómo lo verificamos:** Revisión de `api/package.json` y `web/package.json` sin dependencias nuevas, `npm run build` exitoso en ambos paquetes (`vite build` en `710ms` y `tsc` sin errores) y smoke test local del servidor en puerto `3001` con CORS para `http://localhost:5173`.

---

## 2026-12-04 · Alineación de credenciales de prueba y corrección de fallos en tests y build (#RF1-RF4)
- **Quién:** Maria
- **Herramienta:** Antigravity
- **Prompt (resumido o link a la skill):** Implementación de `web/` con pruebas en Vitest + Testing Library y diagnóstico de fallos usando el enfoque de [`.agents/skills/debug-error/SKILL.md`](../.agents/skills/debug-error/SKILL.md).
- **Qué propuso la IA:** En la primera iteración, el backend usaba `clave-demo-coop1` mientras el frontend esperaba `feria2026`; además, un test de `GestionPedidos` usó `mockResolvedValue(respuestaJson(...))` reutilizando el mismo stream `Response` en dos llamadas seguidas (lanzando `TypeError: Cannot read properties of null`), y `api/tsconfig.json` falló al compilar `build` por incluir `api/vitest.config.ts` fuera de `rootDir: src`.
- **Decisión:** `🟡 ajustado`
- **Por qué:** Era necesario que los accesos rápidos de la UI funcionaran contra la API real, que cada llamada mockeada en Vitest devolviera un `Response` nuevo (`mockImplementation`) y que `api/tsconfig.json` limitara la compilación a `"include": ["src"]` mientras `api/vitest.config.ts` restringe los tests a `src/**/*.test.ts` (evitando ejecutar archivos obsoletos en `api/dist/`).
- **Cómo lo verificamos:** Ejecución completa de `npm run check` y `npm run build` en `api/` (`40/40` tests) y `web/` (`54/54` tests) con 100 % en verde.

---

## 2026-12-04 · Rediseño visual andino y ajustes de responsividad en 375px (#RF1-RF5)
- **Quién:** Maria
- **Herramienta:** Antigravity
- **Prompt (resumido o link a la skill):** Rediseño de `web/src/globales.css` y todos los `.module.css` con paleta andina (terracota `#9A3412`/`#C2410C`, verde cardón `#15803D`, ámbar `#B45309`, fondo `#FAF8F5`) y ergonomía mobile-first en `375px`.
- **Qué propuso la IA:** La versión inicial del frontend ubicaba los estilos globales en `web/src/estilos/globales.css`, usaba una paleta verde genérica, tenía pestañas en grilla rígida de 3 columnas y el atributo HTML `step="any"` en el campo de precio de `GestionProductos.tsx`.
- **Decisión:** `🟡 ajustado`
- **Por qué:** Se reubicó a `web/src/globales.css` con variables CSS semánticas en paleta terracota/arcilla, verde cardón y ámbar; se garantizó `min-height: 44px` en todos los controles táctiles, `flex-wrap: wrap` en pestañas y filtros, `overflow-x: auto` en las tablas de `PanelVentas`, `min-width: 0` para evitar desbordes horizontales en `375px`, y `step={0.01}` en el input de precio.
- **Cómo lo verificamos:** `npm run check` (`54/54` tests), `npm run build` en `web/` sin advertencias y búsqueda estática con `0` ocurrencias de `any` o `@ts-ignore` en todo `api/src/` y `web/src/`.
