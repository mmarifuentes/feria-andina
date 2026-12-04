# Feria Andina

## 1. Qué es Feria Andina

**Feria Andina** es una aplicación web compuesta por dos paquetes TypeScript independientes dentro del mismo repositorio (ambos configurados como módulos ES con `"type": "module"`):

- **Backend (`api/`):** API en Node.js con Express (`^5.3.0`), TypeScript (`^7.0.2`) y el cliente de PostgreSQL `pg` (`^8.23.1`), con tests automatizados mediante Vitest y Supertest. La estructura actual de `api/src/` cubre los módulos de **productos** y **pedidos**.
- **Frontend (`web/`):** aplicación en React (`^19.3.1`), TypeScript (`^7.0.2`), Redux Toolkit (`^2.16.0`), `react-redux` (`^9.3.1`) y CSS Modules, con tests automatizados mediante Vitest, Testing Library y `jsdom`. La estructura actual de `web/src/` cubre los módulos de **catálogo** y **carrito**.

> `<⚠️ COMPLETAR>`: Descripción funcional/de negocio de Feria Andina (objetivo del producto, usuarios finales y alcance general), ya que actualmente no figura en `api/package.json`, `web/package.json` ni `AGENTS.md`.

### Estado actual de la configuración del repositorio

Hoy el repositorio cuenta únicamente con la estructura base de código fuente, verificación de tipos y suites de tests en `api/` y `web/`. Todavía no tiene configurados:

- `<⚠️ COMPLETAR>` Scripts y punto de entrada para levantar el servidor de la API en desarrollo o producción (en `api/package.json` solo existen `test`, `typecheck` y `check`; `api/src/` contiene `aplicacion.ts`, pero no existe `index.js` ni un script de arranque).
- `<⚠️ COMPLETAR>` Bundler, servidor de desarrollo y proceso de compilación para `web/` (en `web/package.json` solo existen `test`, `typecheck` y `check`).
- `<⚠️ COMPLETAR>` Variables de entorno y guía de conexión real a PostgreSQL (el archivo `.gitignore` ignora `.env` y `.env.*`, pero no existe ninguna plantilla ni definición de variables en el repositorio).

---

## 2. Requisitos previos

- **Node.js y npm:** necesarios para instalar dependencias y ejecutar los scripts de `api/` y `web/` (ambos paquetes utilizan `package-lock.json`).
  - `<⚠️ COMPLETAR>`: Versión mínima o recomendada de Node.js y npm (actualmente no está declarada en el campo `engines` de `api/package.json` ni de `web/package.json`; como referencia, ambos paquetes usan `@types/node` `^26.6.11` y `typescript` `^7.0.2`).
- **PostgreSQL:** motor de base de datos utilizado por el backend (`pg` `^8.23.1` en `api/package.json`).
  - `<⚠️ COMPLETAR>`: Versión requerida de PostgreSQL, creación de base de datos, esquema/migraciones y variables de entorno necesarias para la conexión real.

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

### Configuración de entorno y ejecución local

- **Variables de entorno:** `.gitignore` excluye `.env` y `.env.*` para evitar subir credenciales al repositorio. `<⚠️ COMPLETAR>`: documentar qué variables de entorno necesita `api/` (por ejemplo, para conectar a PostgreSQL) y cómo cargarlas localmente.
- **Servidor local / build:** actualmente no existen scripts de inicio, desarrollo ni compilación definidos en `api/package.json` ni en `web/package.json` (aunque `dist/` ya figura en `.gitignore`). `<⚠️ COMPLETAR>`: agregar y documentar el flujo para levantar el backend y el frontend en entorno local.

---

## 4. Cómo verificar tipos y correr los tests

Tanto `api/package.json` como `web/package.json` definen los mismos tres scripts:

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

> **Nota sobre cobertura:** ambos paquetes incluyen `@vitest/coverage-v8` (`^5.1.2`) en `devDependencies` y `.gitignore` ignora la carpeta `coverage/`, pero todavía no existe un script dedicado de cobertura en `package.json`. `<⚠️ COMPLETAR>`: definir un script estándar de cobertura si se desea integrarlo al flujo habitual.

---

## 5. Estructura del proyecto

A continuación se muestra la estructura actual de `api/` y `web/` (omitiendo carpetas generadas o excluidas en `.gitignore`: `node_modules/`, `coverage/`, `dist/`, `.env`, `.env.*` y `.DS_Store`):

```text
feria-andina/
├── .gitignore
├── AGENTS.md
├── README.md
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

- **`api/src/`:** contiene la configuración principal en `aplicacion.ts`, utilidades transversales (`errores/` y `middlewares/`), una organización por capas para **pedidos** (`controladores/`, `rutas/`, `servicios/`, `repositorios/`, `tipos/` y `validaciones/`) y una carpeta por módulo para **productos** (`productos/`). Los tests de rutas conviven en la misma carpeta que los módulos que prueban.
- **`web/src/`:** contiene la configuración común de estado, hooks y tipos (`store.ts`, `hooks.ts`, `types.ts`, `css-modules.d.ts`) y carpetas por funcionalidad (`carrito/` y `catalogo/`), con sus respectivos archivos de estilos CSS Modules y tests junto al código que prueban.
