# Feria Andina

## 1. Qué es Feria Andina

**Feria Andina** es una plataforma web y API REST para gestionar el catálogo y pedidos de cooperativas productoras.

El repositorio está organizado en dos paquetes TypeScript independientes (ambos configurados como módulos ES con `"type": "module"`):

- **Backend (`api/`):** API REST en Node.js con Express (`^5.3.0`), TypeScript (`^7.0.2`) y el cliente de PostgreSQL `pg` (`^8.23.1`), con tests automatizados mediante Vitest y Supertest. Cubre los recursos de **productos** y **pedidos** montados bajo `/api` en `api/src/aplicacion.ts` (ver contrato en [docs/openapi.yaml](docs/openapi.yaml)).
- **Frontend (`web/`):** aplicación en React (`^19.3.1`), TypeScript (`^7.0.2`), Redux Toolkit (`^2.16.0`), `react-redux` (`^9.3.1`) y CSS Modules, con tests automatizados mediante Vitest, Testing Library y `jsdom`. Cubre los módulos de **catálogo** y **carrito**.

### Estado actual del repositorio

- Actualmente los tests y verificaciones (`npm run check`) funcionan completamente **en memoria** (repositorio de pedidos en memoria y ejecutor SQL inyectable/mockeado en los tests de productos), sin requerir archivo `.env` ni una base de datos externa levantada.
- Tanto `api/package.json` como `web/package.json` definen actualmente los scripts `typecheck`, `test` y `check` (no incluyen todavía scripts de servidor de desarrollo ni de compilación).

---

## 2. Requisitos previos

- **Node.js 24** y **npm:** necesarios para instalar dependencias y ejecutar verificaciones de tipos y tests en `api/` y `web/` (ambos paquetes utilizan `package-lock.json`).
- **PostgreSQL (no requerido para el flujo actual):** la API incluye la dependencia `pg` (`^8.23.1`) para operar contra PostgreSQL en un despliegue real, pero hoy no hace falta levantar una base de datos externa ni configurar `.env` para correr `npm run check`.

---

## 3. Instalación

No existe un `package.json` en la raíz del repositorio; las dependencias se instalan de forma independiente en `api/` y en `web/`.

### Instalar dependencias del backend (`api/`)

```bash
cd api
npm install
```

### Instalar dependencias del frontend (`web/`)

```bash
cd web
npm install
```

### Configuración de entorno

- `.gitignore` excluye `.env` y `.env.*` para evitar subir credenciales al repositorio.
- En el estado actual del proyecto **no se requiere crear un archivo `.env`** ni levantar servicios externos para ejecutar las verificaciones y pruebas (`npm run check`), ya que todo corre en memoria.

---

## 4. Cómo verificar tipos y correr los tests

Tanto `api/package.json` como `web/package.json` definen los mismos tres scripts, todos ejecutables en memoria sin `.env` ni base de datos externa:

| Script | Comando subyacente | Propósito |
| --- | --- | --- |
| `npm run typecheck` | `tsc --noEmit` | Verifica el tipado estricto de TypeScript sin emitir archivos |
| `npm test` | `vitest run` | Ejecuta la suite de tests una sola vez |
| `npm run check` | `npm run typecheck && npm test` | Ejecuta la verificación de tipos y luego los tests |

### Backend (`api/`)

Desde la carpeta `api/`:

```bash
# Verificar tipos
npm run typecheck

# Ejecutar tests (Vitest + Supertest)
npm test

# Ejecutar verificación de tipos y tests en secuencia
npm run check
```

### Frontend (`web/`)

Desde la carpeta `web/`:

```bash
# Verificar tipos (también ejecutable con: npx tsc --noEmit)
npm run typecheck

# Ejecutar tests con Vitest + Testing Library + jsdom (también ejecutable con: npx vitest run)
npm test

# Ejecutar verificación de tipos y tests en secuencia
npm run check
```

> **Nota sobre cobertura:** ambos paquetes incluyen `@vitest/coverage-v8` (`^5.1.2`) en `devDependencies` y `.gitignore` ignora la carpeta `coverage/`, aunque por el momento no existe un script dedicado de cobertura en `package.json`.

---

## 5. Estructura del proyecto

A continuación se muestra la estructura actual de `api/`, `web/` y la documentación principal del contrato (omitiendo carpetas generadas o excluidas en `.gitignore`: `node_modules/`, `coverage/`, `dist/`, `.env`, `.env.*` y `.DS_Store`):

```text
feria-andina/
├── .gitignore
├── AGENTS.md
├── README.md
├── docs/
│   ├── api-pedidos.md
│   └── openapi.yaml
├── api/
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   └── src/
│       ├── aplicacion.ts
│       ├── controladores/
│       │   └── pedidos.controlador.ts
│       ├── errores/
│       │   └── errorAplicacion.ts
│       ├── middlewares/
│       │   └── manejadorErrores.ts
│       ├── productos/
│       │   ├── productos.rutas.test.ts
│       │   ├── productos.rutas.ts
│       │   └── productos.servicio.ts
│       ├── repositorios/
│       │   └── pedidos.repositorio.ts
│       ├── rutas/
│       │   ├── pedidos.rutas.test.ts
│       │   └── pedidos.rutas.ts
│       ├── servicios/
│       │   └── pedidos.servicio.ts
│       ├── tipos/
│       │   └── pedidos.tipos.ts
│       └── validaciones/
│           └── pedidos.validaciones.ts
└── web/
    ├── package.json
    ├── package-lock.json
    ├── tsconfig.json
    ├── vitest.config.ts
    └── src/
        ├── css-modules.d.ts
        ├── hooks.ts
        ├── store.ts
        ├── types.ts
        ├── carrito/
        │   ├── calcularTotal.test.ts
        │   └── calcularTotal.ts
        └── catalogo/
            ├── Catalogo.module.css
            ├── Catalogo.tsx
            ├── catalogoSlice.ts
            ├── TarjetaProducto.module.css
            ├── TarjetaProducto.test.tsx
            └── TarjetaProducto.tsx
```

### Resumen de organización

- **`api/src/`:** contiene la configuración de Express en `aplicacion.ts`, utilidades transversales (`errores/` y `middlewares/`), una organización por capas para **pedidos** (`controladores/`, `rutas/`, `servicios/`, `repositorios/`, `tipos/` y `validaciones/`) y una carpeta por módulo para **productos** (`productos/`). Los tests de rutas conviven en la misma carpeta que los módulos que prueban.
- **`web/src/`:** contiene la configuración común de estado, hooks y tipos (`store.ts`, `hooks.ts`, `types.ts`, `css-modules.d.ts`) y carpetas por funcionalidad (`carrito/` y `catalogo/`), con sus respectivos archivos de estilos CSS Modules y tests junto al código que prueban.
- **`docs/`:** contiene el contrato de la API en [docs/api-pedidos.md](docs/api-pedidos.md) y la especificación OpenAPI 3.1.0 en [docs/openapi.yaml](docs/openapi.yaml).
