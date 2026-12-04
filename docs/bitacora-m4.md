# Bitácora M4 · Calidad antes del deploy

## Tests
- **Regla elegida:** Descuento mayorista en `web/src/carrito/calcularTotal.ts` (`>= 10` unidades por ítem aplica 10 % de descuento; `< 10` unidades aplica 0 %, prevaleciendo el mayor descuento entre el promocional y el mayorista sin acumularse) y creación atómica de pedidos en `POST /api/pedidos`.
- **Casos borde de la IA (✅ validados / ❌ descartados):**
  - ✅ **Límites de frontera (`9`, `10`, `11` unidades):** Validados con `it.each` para verificar el salto exacto en 10 unidades.
  - ✅ **Vacíos y mínimos:** Carrito vacío (`[]`) y `cantidad = 0` (verificando resultado `0` sin `-0`).
  - ✅ **Valores inválidos:** Cantidades negativas (`-1`, `-10` cuyo valor absoluto coincide con el umbral 10), cantidades no enteras (`9.5`, `9.99`), precios negativos o no finitos (`NaN`, `Infinity`) y descuentos fuera de `[0, 1]`.
  - ✅ **Composición multi-ítem y redondeo:** Carrito con dos ítems distintos de `6` y `4` unidades (`0 %` en cada uno porque el umbral es por ítem), carrito mixto de `10` y `3` unidades, y redondeo con centavos (`19.99 * 10 = 179.91`).
  - ❌ **Coerción de tipos en tiempo de ejecución (`"10"`, `true`, `{}`):** Descartado en `calcularTotal.ts` porque el frontend usa TypeScript estricto (`readonly ItemCarrito[]`) y los payloads crudos se validan en la capa de entrada de la API.
  - ❌ **Transiciones dinámicas de UI (subir de 9 a 10 y bajar a 9) y stock insuficiente:** Descartados del cálculo puro porque `calcularTotal` es una función sin estado y la validación de stock pertenece a los tests de integración de `POST /api/pedidos`.
- **Qué mostró la cobertura:**
  - En `web/` (`npx vitest run --coverage`): **100 %** de líneas y funciones cubiertas (`95.23 %` de ramas). Solo quedó sin activar la rama verdadera de `Object.is(redondeado, -0)` (línea 22 de `calcularTotal.ts`) porque las validaciones previas bloquean entradas negativas.
  - En `api/` (`npx vitest run --coverage`): **96.5 %** de líneas y **95.06 %** de ramas cubiertas. Quedaron sin ejecutar líneas auxiliares en `pedidos.repositorio.ts` (`56-58, 108`, carga inicial de pedidos precargados) y ramas defensivas en `pedidos.validaciones.ts` (`23, 41`).

## Refactors
(Se identificaron 4 code smells en el diagnóstico inicial sin cambios y se aplicaron 2 en commits separados con los tests en verde).

| Smell | Archivo | Commit |
|---|---|---|
| Duplicación de clonado defensivo (`clonarPedido`) y literales mágicos en generación de IDs (`"ped-"`, padding `3`) | `api/src/repositorios/pedidos.repositorio.ts` | `refactor(repositorio): extraer clonarPedido y constantes de generacion de ID` |
| Función larga (`crearPedido`) mezclando acceso al repositorio, validaciones de dominio y cálculo de importes | `api/src/servicios/pedidos.servicio.ts` | `refactor(servicios): extraer funciones puras de validacion y calculo en crearPedido` |

## Code review (PR: rama `feat/catalogo-m3` contra `main`)
| Comentario de la IA | Veredicto | Motivo |
|---|---|---|
| 1. *Race condition* y falta de cancelación (`AbortController`) en `Catalogo.tsx` y `catalogoSlice.ts` al cambiar rápido de `cooperativaId` | 🟢 Correcto | Si una respuesta anterior llega más tarde que la nueva, pisa el catálogo visible con productos de otra cooperativa. |
| 2. Posible desborde de `OFFSET` en `productos.rutas.ts` y `productos.servicio.ts` al recibir `pagina = Number.MAX_SAFE_INTEGER` | 🟢 Correcto | Multiplicar `(pagina - 1) * 20` sin cota máxima excede `INT4` de PostgreSQL (`2147483647`) y provoca un error `500` en lugar de `400`. |
| 3. Type guard `esProducto` permisivo en `catalogoSlice.ts` y falta de tests en el slice/componente | 🟡 Discutible | Endurecer `esProducto` con `Number.isFinite` y `>= 0` es buena defensa, pero la validación de negocio ocurre en la API y `TarjetaProducto.test.tsx` sí existe en el módulo. |
| 4. Agregar desempate `id ASC` en `ORDER BY` de `productos.servicio.ts` y validar `calcularDesplazamiento(0)` | 🔴 Incorrecto | `calcularDesplazamiento` solo recibe páginas ya validadas (`>= 1`) por el controlador, y alterar la query SQL rompe innecesariamente las aserciones de tests existentes sin aportar valor al MVP. |

- **Mi observación:** La IA revisó tipos, paginación y desempates SQL, pero no advirtió que `GET /api/productos` no filtra productos o cooperativas inactivas (`activo = true`) ni restringe la enumeración secuencial de catálogos por `cooperativaId`.

## Seguridad
- **`npm audit` e historial de secretos:** `npm audit` arrojó **0 vulnerabilidades** tanto en `api/` como en `web/`. Además, `git log --all --full-history -- "**/.env*"` confirmó que no existe ni existió ningún archivo `.env` ni credencial en el historial del repositorio.
- **Vulnerabilidad corregida:** Falta de autenticación y validación de pertenencia de cooperativa en `POST /api/pedidos` (`api/src/controladores/pedidos.controlador.ts`), que permitía a cualquier cliente o usuario de otra cooperativa (`coop-002`) crear pedidos y descontar stock de `coop-001` (**categoría OWASP Top 10:2025:** `A01:2025 – Broken Access Control`). Se exigió la cabecera `x-cooperativa-id` (`401` si falta) y se verificó coincidencia con `cooperativaId` del pedido devolviendo `404` si no pertenece al solicitante (para no confirmar existencia del recurso).
- **Test que lo demuestra:** Suite `Seguridad · A01:2025 Broken Access Control` en `api/src/rutas/pedidos.rutas.test.ts` (2 tests con Supertest que fallaban devolviendo `201` antes del fix y pasan devolviendo `401` sin cabecera y `404` sin descontar stock cuando `coop-002` intenta operar sobre `coop-001`).

## Reflexión
- **¿Qué caso borde no se te habría ocurrido sin la IA? ¿Y cuál propuso la IA que no tenía sentido?**
  Sin la IA no se me habría ocurrido probar una cantidad negativa cuyo valor absoluto coincidiera exactamente con el umbral (`-10`), ni verificar que `-0` no apareciera al multiplicar por `0`. En cambio, propuso testear coerción de tipos en tiempo de ejecución (`"10"`, `{}`) dentro de `calcularTotal.ts`, lo cual no tiene sentido en una función interna tipada con TypeScript estricto.
- **¿Qué comentario de la IA te costó más evaluar?**
  El comentario sobre endurecer `esProducto` en `catalogoSlice.ts` y la supuesta falta de tests del catálogo (🟡 discutible), porque mezclaba un consejo válido de programación defensiva con una afirmación inexacta sobre la ausencia de pruebas en el frontend.
- **¿Qué regla nueva sumarías al `AGENTS.md` para que la IA no repita un problema de seguridad?**
  Sumaría en la sección *Lo que la IA NO debe hacer* / *Convenciones*: *"En todo endpoint que cree, consulte o modifique recursos de una cooperativa, verificar siempre que el identificador de la cooperativa autenticada coincida con el dueño del recurso, devolviendo `404` si no coincide para evitar enumeración (OWASP A01)."*