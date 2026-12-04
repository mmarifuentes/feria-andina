# Bitácora M5 · Feria Andina se verifica sola

## README
- **Qué falló al seguirlo en limpio:** Al clonar el repositorio en una carpeta limpia (`feria-andina-limpio`), `npm test` fallaba con `Error: no test specified` porque `api/package.json` y `web/package.json` conservaban el script placeholder de `npm init -y`. Además, el borrador inicial tenía marcas `<⚠️ COMPLETAR>` y no aclaraba que no existe un `package.json` en la raíz ni archivo `.env` requerido para correr los tests en memoria.
- **Qué corregí:** Actualicé `"scripts"` en `api/package.json` y `web/package.json` (`"test": "vitest run"`, `"typecheck": "tsc --noEmit"` y `"check": "npm run typecheck && npm test"`), completé las marcas `<⚠️ COMPLETAR>` en `README.md` con los requisitos reales (Node.js 24 y npm) y documenté los comandos exactos por carpeta (`cd api` y `cd web`).

## OpenAPI
- **Diferencias que encontró la comparación:** Al comparar `docs/openapi.yaml` contra `api/src/productos/productos.rutas.ts` y `api/src/rutas/pedidos.rutas.ts`, `GET /api/productos` y `POST /api/pedidos` coinciden exactamente en parámetros, cabecera `x-cooperativa-id`, esquemas y códigos HTTP (`200`, `201`, `400`, `401`, `404`, `409`, `500`). En cambio, `GET /api/pedidos/{id}` y `PATCH /api/pedidos/{id}/estado` figuran en el contrato original (`docs/api-pedidos.md`) pero todavía no están implementados ni registrados en `api/src/rutas/pedidos.rutas.ts`, por lo que quedaron marcados explícitamente como pendientes en la especificación.

## PR y versión
- **PR:** https://github.com/mmarifuentes/feria-andina/pull/2
- **Versión nueva y por qué (SemVer):** `1.1.0` (**MINOR**). Se incrementa la versión menor siguiendo Semantic Versioning porque se incorporaron nuevas funcionalidades compatibles hacia atrás (catálogo de productos en API y Web, cálculo de descuento mayorista, creación de pedidos con control de acceso por cooperativa y automatización del ciclo de desarrollo) sin romper contratos existentes.

## Pipeline
- **Corrida en rojo:** https://github.com/mmarifuentes/feria-andina/actions/runs/47388289705
 · Qué test rompí: en `web/src/carrito/calcularTotal.test.ts` cambié temporalmente `expect(calcularTotal([])).toBe(0)` por `expect(calcularTotal([])).toBe(999)` para verificar que GitHub Actions detuviera el PR.
- **Corrida en verde:** https://github.com/mmarifuentes/feria-andina/actions/runs/47388970150

## Automatizaciones
| Tarea | Script o IA | Por qué |
|---|---|---|
| Verificar tipos y ejecutar todos los tests (`npm run check`) | Script de npm | Es una tarea fija y determinista que siempre ejecuta los mismos comandos (`tsc --noEmit && vitest run`); un script es inmediato, gratuito y da siempre el mismo resultado. |
| Redactar descripción del Pull Request (`/describir-pr`) | Comando personalizado de IA (Skill) | Requiere leer el `diff` y el historial de commits de la rama contra `main` para resumir cambios, impacto y riesgos en lenguaje claro antes de la revisión humana. |
| Control de calidad en cada PR (`.github/workflows/ci.yml`) | Pipeline de CI (GitHub Actions) | Automatiza la ejecución de `npm ci` y `npm run check` en `./api` y `./web` en cada PR hacia `main` sin depender de la memoria del equipo. |

- **Lo que decidí no automatizar:** El merge de los Pull Requests hacia `main`, la publicación de releases o comunicaciones a las cooperativas y el manejo de credenciales/secretos reales, porque requieren criterio de negocio y aprobación humana antes de impactar en producción.