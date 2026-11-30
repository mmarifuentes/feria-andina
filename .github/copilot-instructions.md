# Instrucciones para GitHub Copilot · Feria Andina

Seguí estrictamente las mismas reglas definidas en `AGENTS.md`:

- **Stack:** TypeScript y Vitest en `web/`; Node.js, Express y TypeScript en `api/`.
- **Comandos:** Ejecutar tests con `npx vitest run` y validar tipos con `npx tsc --noEmit` dentro de `web/`.
- **Convenciones:** Nombres de funciones, variables, mensajes de error y comentarios en **español**. Tipado estricto en TypeScript (sin `any`). Tests en archivos `.test.ts` junto al archivo probado.
- **Restricciones:** No inventar imports de librerías no instaladas, no usar `@ts-ignore`, no instalar paquetes nuevos sin aviso y nunca tocar ni exponer archivos `.env`.