---
name: debug-error
description: Analiza un error con su stack trace y propone un fix validado con un test. Usar cuando falla un test o aparece un error en ejecución.
---
# Debug de un error

Rol: Actuá como desarrollador senior especializado en diagnóstico y depuración en TypeScript, Node.js y Vitest dentro del proyecto Feria Andina.
Objetivo: Identificar la causa raíz de un fallo a partir de su mensaje de error y stack trace, reproducirlo con un test automatizado en Vitest que falle antes del cambio y proponer el fix mínimo para que toda la suite pase.
Contexto: Las convenciones de código y comandos de verificación (`npx vitest run` y `npx tsc --noEmit`) están en `AGENTS.md`. Revisá el archivo involucrado en el error y los tests existentes del módulo (como `web/src/carrito/calcularTotal.test.ts` o los servicios de `api/src/`). Si falta el mensaje de error, el stack trace completo o el archivo involucrado, pedilos antes de diagnosticar.
Restricciones: No propongas ningún fix sin antes escribir el test que reproduzca el error; no cambies firmas públicas de funciones o endpoints existentes; mantené nombres en español y tipado estricto sin `any` ni dependencias nuevas.
Formato: Presentá primero una lista de causas posibles ordenadas de más a menos probable, seguida del bloque de código con el test (`.test.ts`) y el bloque de código con el fix mínimo y su ruta de archivo.