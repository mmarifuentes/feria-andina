# Impacto del uso de IA · Feria Andina

Medición honesta del tiempo estimado sin IA frente al tiempo real con IA (incluyendo revisión de diffs, pruebas y retrabajo) en 6 tareas concretas del MVP (RF1 a RF5).

| Tarea | Estimado sin IA | Real con IA | Errores encontrados | Retrabajo | ¿Valió la pena? |
| --- | --- | --- | --- | --- | --- |
| Plan de trabajo (`docs/plan.md`) e historias RF1–RF5 con criterios verificables | 90 min | 20 min | 0 | 5 min (chequeo de alcance contra el brief para excluir pagos/envíos/notificaciones) | Sí, mucho |
| Contrato OpenAPI 3.1.0 (`docs/openapi.yaml` v2.0.0) y auditoría contra `api/src/` | 120 min | 35 min | 5 discrepancias menores en ejemplos (`Cooperativa Quebrada`, clave demo, totales semilla y `400` de categoría) | 10 min (sincronización de ejemplos y validación de los 27 `$ref`) | Sí, mucho |
| Backend RF1–RF5 (`api/src/`), repositorio compartido en memoria y SQL parametrizado | 240 min | 75 min | 2 (`node --experimental-strip-types` falló con imports `.js`; `api/tsconfig.json` incluía `vitest.config.ts` fuera de `rootDir`) | 20 min (migración de tipos de `pedidos` de IDs string a numéricos y ajuste de `build`/`dev`) | Sí |
| Suite de 40 tests de integración y SQL parametrizado en `api/` (Vitest + Supertest) | 150 min | 35 min | 1 (Vitest detectó tests duplicados compilados en `api/dist/`) | 10 min (creación de `api/vitest.config.ts` con `include: ["src/**/*.test.ts"]`) | Sí, mucho |
| Frontend completo RF1–RF5 (`web/src/`), Redux, cliente HTTP y 54 tests con Testing Library | 300 min | 95 min | 2 (clave de prueba desalineada `clave-demo-*` vs `feria2026`; `mockResolvedValue` reutilizando el mismo `Response` en `GestionPedidos.test.tsx`) | 25 min (alineación de claves en `api/` y corrección del mock con `mockImplementation`) | Sí |
| Rediseño visual andino (`375px`), actualización de `README.md`, `CHANGELOG.md` y verificación de CI | 120 min | 40 min | 1 (ruta inicial `web/src/estilos/globales.css` y atributo HTML `step="any"`) | 10 min (mover a `web/src/globales.css`, cambiar a `step={0.01}` y correr `check` + `build`) | Sí |

## Conclusión

- **Ahorro neto real:** ~17 horas estimadas manualmente frente a **~5 horas reales** (incluyendo ~80 minutos de revisión, depuración y retrabajo), lo que representa una reducción cercana al **70 %** del tiempo total de entrega sin sacrificar calidad de tipos ni cobertura de tests (`94` tests en verde entre `api/` y `web/`).
- **Dónde aportó más valor:** en redactar el contrato OpenAPI 3.1.0, construir la base repetitiva de rutas/validaciones/componentes CSS Modules y generar suites amplias de casos borde (`400`, `401`, `403`, `404`, `409`).
- **Dónde exigió mayor criterio humano:** en mantener la consistencia entre decisiones previas y nuevas (IDs numéricos vs string, estados de pedido, claves de demo), evitar dependencias innecesarias y verificar siempre con `npm run check` y `npm run build` en lugar de confiar en la primera salida generada.
