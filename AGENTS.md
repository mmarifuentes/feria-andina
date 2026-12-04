# Reglas del proyecto · Feria Andina

## Stack tecnológico
- **Frontend (`web/`):** React, TypeScript, Redux Toolkit, CSS Modules y Vitest + Testing Library para tests.
- **Backend (`api/`):** Node.js, Express, TypeScript, PostgreSQL (`pg`) y Vitest + Supertest para tests.

## Comandos principales
- Instalar dependencias (en `web/` o `api/`): `npm install`
- Ejecutar tests en `web/`: `npx vitest run`
- Verificar tipos en `web/`: `npx tsc --noEmit`

## Convenciones de código
- Escribir nombres de funciones, variables, mensajes de error y comentarios en **español**.
- Usar tipado estricto en TypeScript; evitar `any`.
- Crear funciones puras y modulares.
- Guardar los tests con sufijo `.test.ts` en la misma carpeta del módulo que prueban.

## Lo que la IA NO debe hacer
- **No inventar librerías ni imports** que no estén instalados en `package.json`.
- **No leer ni modificar** archivos `.env` ni escribir credenciales en el código.
- **No usar `any`** ni desactivar errores con `@ts-ignore`.
- **No instalar dependencias nuevas** sin pedir confirmación previa.