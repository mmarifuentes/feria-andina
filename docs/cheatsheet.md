# Cheatsheet del equipo · Feria Andina

Guía rápida de una página para sumarte al desarrollo del MVP (RF1 a RF5) desde el primer día.

## 1. Los 5 prompts y skills que más usamos

| Skill / Prompt | Cuándo usarlo |
| --- | --- |
| `/nuevo-endpoint` ([SKILL.md](../.agents/skills/nuevo-endpoint/SKILL.md)) | Implementar o ampliar una ruta en `api/` (ruta, controlador, servicio, validación y `.test.ts`) respetando `docs/openapi.yaml`. |
| `/debug-error` ([SKILL.md](../.agents/skills/debug-error/SKILL.md)) | Cuando falla un test o hay error en ejecución: primero escribe el test que reproduce el fallo y recién después aplica el fix mínimo. |
| `/refactor-seguro` ([SKILL.md](../.agents/skills/refactor-seguro/SKILL.md)) | Mejorar legibilidad o modularidad de código con tests existentes sin alterar firmas públicas ni comportamiento. |
| `/describir-pr` ([SKILL.md](../.agents/skills/describir-pr/SKILL.md)) | Generar la descripción del Pull Request a partir de `git diff main...HEAD` y los comandos reales del repo (`Qué cambia / Por qué / Cómo probarlo / Riesgos`). |
| **Prompt de diseño OpenAPI primero** | Antes de codificar una feature, pedir el diseño de rutas, cabeceras (`x-usuario-rol`, `x-cooperativa-id`), códigos HTTP y SQL parametrizado **sin tocar código** hasta aprobar el contrato en `docs/openapi.yaml`. |

## 2. Comandos reales del proyecto

No hay `package.json` en la raíz: los comandos se ejecutan dentro de `api/` o `web/` (Node.js 24, sin `.env` ni PostgreSQL requeridos para desarrollo o CI):

| Acción | En `api/` (puerto `3001`) | En `web/` (puerto `5173`) |
| --- | --- | --- |
| Instalar dependencias | `npm install` | `npm install` |
| Levantar en local | `npm run dev` | `npm run dev` |
| Verificar tipos (`tsc --noEmit`) | `npm run typecheck` | `npm run typecheck` |
| Correr tests (Vitest) | `npm test` | `npm test` |
| Verificación completa (CI) | `npm run check` | `npm run check` |
| Compilar / empaquetar | `npm run build` | `npm run build` |

- **Credenciales locales de prueba:** `coop1@feriaandina.ar` (Cooperativa 1 «Manos de la Quebrada»), `coop2@feriaandina.ar` (Cooperativa 2 de control) y `comprador@feriaandina.ar`, todos con clave `feria2026`.

## 3. Reglas clave de `AGENTS.md`

- **Idioma:** nombres de funciones, variables, comentarios, tests y mensajes `{ "error": string }` en **español**.
- **Tipado estricto:** prohibido usar `any`, `@ts-ignore` o `@ts-expect-error`.
- **Modularidad y tests:** funciones puras y modulares; cada módulo lleva su `.test.ts` / `.test.tsx` en la misma carpeta.
- **Dependencias y secretos:** no inventar imports, no instalar paquetes nuevos sin confirmación previa y nunca leer ni modificar archivos `.env` ni exponer credenciales reales.
- **Alcance del MVP:** únicamente RF1–RF5 (nada de pagos en línea, envíos ni notificaciones) y nadie mergea a `main` con `.github/workflows/ci.yml` en rojo.

## 4. Errores típicos de la IA en Feria Andina y cómo detectarlos

- **Desalineación con el contrato OpenAPI:** inventar nombres de estado (`pendiente`/`cancelado` en vez de `recibido -> preparado -> entregado`) o mezclar IDs string con numéricos. *Detección:* revisar contra `docs/openapi.yaml` y correr `npm run check`.
- **Reutilizar un `Response` en mocks de `fetch`:** usar `mockResolvedValue(new Response(...))` hace fallar la segunda llamada al consumir el body. *Detección:* usar siempre `mockImplementation(async () => new Response(...))`.
- **Sugerir librerías extra o features fuera de alcance:** proponer plugins de Vite, ORMs o pagos en línea. *Detección:* revisar `git diff */package.json` y el alcance de `docs/plan.md`.
- **Desbordes en móvil `375px`:** grillas rígidas o tablas sin scroll horizontal. *Detección:* verificar `min-width: 0`, `flex-wrap: wrap`, `overflow-x: auto` en tablas y botones `>= 44px`.

## 5. Cuándo NO conviene usar la IA

- Para **decidir alcance de producto o prioridades de negocio** (eso es criterio del equipo y del brief).
- Para **aprobar PRs o controles de seguridad (`401`/`403`/`404`) sin revisión humana** del diff y ejecución real de `npm run check`.
- Para **manipular archivos `.env`, secretos o credenciales de producción**.
- Para **cambios triviales de una línea** donde ya sabés exactamente el archivo y el cambio: editarlo a mano es más rápido y evita ruido en el diff.
