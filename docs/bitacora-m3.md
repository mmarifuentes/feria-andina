# Bitácora M3 · Catálogo de Feria Andina

## Herramienta usada
- **Antigravity**

## Decisiones sobre el código de la IA

### 1. Endpoint `GET /api/productos` con consultas parametrizadas y validaciones (`api/src/productos/`)
- **Decisión:** 🟢 aceptar
- **Por qué:** La consulta SQL usa exclusivamente parámetros posicionales (`$1`, `$2`, `$3`) trayendo solo las columnas necesarias (`id`, `nombre`, `precio`, `stock`, `categoria`) con paginación de a 20 resultados. Además, valida `cooperativaId` y `pagina` antes de consultar PostgreSQL devolviendo `400` con `{ error }` en español y oculta errores internos ante fallos `500`.
- **Qué cambié:** Ningún cambio en la lógica; revisé que los 6 tests con Supertest cubrieran casos válidos (`200`), parámetros inválidos (`400`) y fallos de base de datos (`500`).

### 2. Cambio de `"type": "module"` en `api/package.json` y `css-modules.d.ts` en `web/`
- **Decisión:** 🟡 ajustar
- **Por qué:** Al generar el backend y el frontend, la IA modificó `"type"` a `"module"` en `api/package.json` y creó `web/src/css-modules.d.ts` para que `tsconfig.json` (`nodenext` + tipado estricto) aceptara los imports `.js` y los archivos `.module.css` sin usar `any`.
- **Qué cambié:** Verifiqué que el cambio no agregara dependencias externas no autorizadas y ejecuté `npx tsc --noEmit` en ambas carpetas (`api/` y `web/`) para confirmar que compilara con 0 errores antes de aceptar los archivos.

### 3. Slice `catalogo` y componentes `Catalogo` y `TarjetaProducto` (`web/src/catalogo/`)
- **Decisión:** 🟢 aceptar
- **Por qué:** El estado compartido del catálogo vive en Redux Toolkit (`createAsyncThunk` con estados `'inicial' | 'cargando' | 'listo' | 'error'`), los componentes usan `useAppSelector` y `useAppDispatch`, `useEffect` declara `[dispatch, cooperativaId]`, las listas usan `key={producto.id}` y los estilos están aislados en CSS Modules sin ningún `any`.
- **Qué cambié:** Verifiqué la documentación JSDoc de `TarjetaProducto` y validé que su suite en Testing Library consultara elementos por rol (`getByRole`) y texto (`getByText` / `queryByText`), cubriendo el caso sin stock (`stock: 0`).

## Prueba de los tests
- **Qué rompí a propósito:** En `web/src/catalogo/TarjetaProducto.tsx` forcé temporalmente `const sinStock = false;` en lugar de `producto.stock === 0` para simular que la tarjeta mostrara el precio aunque no hubiera unidades disponibles.
- **Qué test falló:** Al ejecutar `npx vitest run` en `web/`, falló el test `'muestra "Sin stock" y oculta el precio cuando el stock es 0'` en `src/catalogo/TarjetaProducto.test.tsx`, porque `screen.getByText("Sin stock")` no encontró el texto esperado y `screen.queryByText(/\$/)` detectó el precio `$3.200` visible. Al restaurar `producto.stock === 0`, la suite volvió a pasar completa (6/6 tests en verde).

## Lo que sumaría al AGENTS.md
- Agregar una regla explícita en la sección **Convenciones de código** para el backend y frontend:
  - *"En consultas SQL con `pg`, usar exclusivamente parámetros posicionales (`$1`, `$2`...); nunca interpolar variables en el string SQL."*
  - *"Todo componente nuevo debe entregarse junto con su documentación JSDoc y sus tests en Testing Library buscando elementos por rol o texto."*