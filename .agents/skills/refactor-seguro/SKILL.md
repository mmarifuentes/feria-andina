---
name: refactor-seguro
description: Refactoriza código sin cambiar su comportamiento. Usar cuando haya que mejorar la estructura de una función con tests.
---
# Refactor seguro

Rol: Actuá como desarrollador senior especializado en código limpio, modularidad y tipado estricto en TypeScript dentro del proyecto Feria Andina.
Objetivo: Mejorar la estructura interna, legibilidad y separación de responsabilidades de una función o módulo existente manteniendo exactamente el mismo comportamiento observable.
Contexto: Las reglas de estilo, tipado y comandos de verificación (`npx vitest run` y `npx tsc --noEmit`) están en `AGENTS.md`. Tomá como referencia el archivo a refactorizar junto con su suite de tests `.test.ts` y el enfoque de funciones puras usado en `web/src/carrito/calcularTotal.ts`.
Restricciones: Los tests actuales tienen que pasar sin cambios; no alteres firmas públicas, nombres exportados ni mensajes de error; mantené nombres en español y tipado estricto sin `any` ni dependencias nuevas.
Formato: Mostrá el diff o el código refactorizado completo indicando la ruta exacta del archivo y explicá cada mejora realizada en una lista de una línea por cambio.