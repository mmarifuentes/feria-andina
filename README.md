# Feria Andina

## 1. Qué es Feria Andina (MVP · «Manos de la Quebrada»)

**Feria Andina** es una plataforma web y API REST orientada a cooperativas productoras —tomando como cooperativa principal de referencia a **«Manos de la Quebrada»** (Cooperativa #1) y a **«Sabores de los Valles»** (Cooperativa #2 de control)— para publicar productos con stock, recibir pedidos sin sobreventa, gestionar su preparación y entrega, y consultar ventas por producto y por mes.

El MVP implementa estrictamente los cinco requerimientos funcionales del brief (**RF1 a RF5**):

- **RF1 · Acceso por rol:** login simple (`POST /api/auth/login`) con roles `cooperativa` y `comprador` y vistas separadas por perfil.
- **RF2 · ABM de productos con stock:** catálogo paginado (`GET /api/productos`) y gestión propia por cooperativa (`POST`, `PUT` y `DELETE /api/productos/:id` con baja lógica para preservar el historial de ventas).
- **RF3 · Armado y confirmación de pedidos:** carrito interactivo con descuento mayorista del 10 % desde 10 unidades (`calcularTotal`) y confirmación en servidor (`POST /api/pedidos`) en estado inicial `recibido`, rechazando con `409` sin descuento parcial si falta stock.
- **RF4 · Gestión de estados de pedido:** listado filtrable (`GET /api/pedidos`) y transición estricta `recibido -> preparado -> entregado` (`PATCH /api/pedidos/:id/estado`), devolviendo `409` en saltos inválidos y `404` si el pedido pertenece a otra cooperativa.
- **RF5 · Panel de ventas:** métricas resumidas y tablas por producto y por mes `YYYY-MM` (`GET /api/ventas`), con consultas SQL parametrizadas exportadas y estado vacío explícito si no hay ventas.

### Arquitectura de paquetes

El repositorio está organizado en dos paquetes TypeScript independientes (`"type": "module"`):

- **Backend (`api/`):** Node.js, Express (`^5.3.0`), TypeScript (`^7.0.2`), `pg` (`^8.23.1`) y Vitest + Supertest. Funciona completamente en memoria con datos semilla realistas y mantiene exportadas y testeadas las consultas SQL parametrizadas (`$1`, `$2`...) en `productos.servicio.ts` y `ventas.servicio.ts`. Ver contrato OpenAPI 3.1.0 en [docs/openapi.yaml](docs/openapi.yaml).
- **Frontend (`web/`):** React (`^19.3.1`), TypeScript (`^7.0.2`), Redux Toolkit (`^2.16.0`), `react-redux` (`^9.3.1`), CSS Modules (mobile-first desde `375px` con paleta andina en terracota, verde cardón y ámbar), Vite (`8.4.0`) y Vitest + Testing Library + `jsdom`.

---

## 2. Requisitos previos

- **Node.js 24** y **npm** (ambos paquetes fijan sus dependencias con `package-lock.json` y el CI en `.github/workflows/ci.yml` corre sobre Node.js 24).
- **Sin `.env` ni PostgreSQL requeridos para desarrollo local o CI:** toda la aplicación y las suites de tests corren sobre el repositorio compartido en memoria sin credenciales ni servicios externos.

---

## 3. Instalación

No existe un `package.json` en la raíz del repositorio; las dependencias se instalan por separado en `api/` y `web/`:

```bash
# Backend
cd api
npm install

# Frontend (en otra terminal o volviendo a la raíz)
cd ../web
npm install
```

---

## 4. Cómo levantar el proyecto en local

1. **Levantar la API (puerto `3001`, CORS habilitado para `http://localhost:5173`):**

   ```bash
   cd api
   npm run dev
   ```

   La API queda disponible en `http://localhost:3001/api`.

2. **Levantar la interfaz web (puerto `5173`):**

   ```bash
   cd web
   npm run dev
   ```

   Abrí `http://localhost:5173` en el navegador (pensado para usarse tanto en celular `375px` como en escritorio).

### Credenciales de prueba (datos semilla)

La pantalla de acceso incluye botones de ingreso rápido precargados con estas credenciales de demostración:

| Perfil | Email | Clave | Cooperativa |
| --- | --- | --- | --- |
| Cooperativa «Manos de la Quebrada» | `coop1@feriaandina.ar` | `feria2026` | Cooperativa `1` (con catálogo y 3 pedidos iniciales en `recibido`, `preparado` y `entregado`) |
| Comprador | `comprador@feriaandina.ar` | `feria2026` | Sin cooperativa asignada (`comprador`) |
| Cooperativa «Sabores de los Valles» *(control)* | `coop2@feriaandina.ar` | `feria2026` | Cooperativa `2` (sin pedidos iniciales, ideal para probar aislamiento `404` y estado vacío de RF5) |

---

## 5. Cómo correr tests y compilar

Tanto `api/package.json` como `web/package.json` comparten los siguientes scripts:

| Script | Propósito |
| --- | --- |
| `npm run typecheck` | Verifica tipado estricto con `tsc --noEmit` (cero `any`) |
| `npm test` | Ejecuta la suite automatizada en Vitest (`vitest run`) |
| `npm run check` | Ejecuta `typecheck` y `test` en secuencia (mismo comando del CI) |
| `npm run build` | Compila `api/` hacia `api/dist/` (`tsc`) o empaqueta `web/` hacia `web/dist/` (`vite build`) |
| `npm run dev` | Levanta el servidor local (`3001` en `api/`, `5173` en `web/`) |

```bash
# Verificar backend (40 tests de integración y SQL parametrizado)
cd api
npm run check
npm run build

# Verificar frontend (54 tests unitarios y de componentes con Testing Library)
cd ../web
npm run check
npm run build
```

En cada `push` o `pull_request` hacia `main`, GitHub Actions ejecuta [.github/workflows/ci.yml](.github/workflows/ci.yml) corriendo `npm ci` y `npm run check` en `./api` y `./web`.

---

## 6. Estructura del repositorio

```text
feria-andina/
├── .github/
│   ├── copilot-instructions.md
│   └── workflows/
│       └── ci.yml
├── .agents/skills/
├── .gitignore
├── AGENTS.md
├── CHANGELOG.md
├── README.md
├── docs/
│   ├── api-pedidos.md
│   ├── openapi.yaml
│   ├── plan.md
│   └── bitacora-m*.md
├── api/
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   ├── vitest.config.ts
│   └── src/
│       ├── aplicacion.ts
│       ├── index.ts
│       ├── auth/
│       │   ├── auth.rutas.ts
│       │   ├── auth.rutas.test.ts
│       │   ├── auth.servicio.ts
│       │   └── auth.validaciones.ts
│       ├── controladores/
│       │   └── pedidos.controlador.ts
│       ├── errores/
│       │   └── errorAplicacion.ts
│       ├── middlewares/
│       │   ├── autenticacion.ts
│       │   ├── cors.ts
│       │   └── manejadorErrores.ts
│       ├── productos/
│       │   ├── productos.rutas.ts
│       │   ├── productos.rutas.test.ts
│       │   ├── productos.servicio.ts
│       │   └── productos.validaciones.ts
│       ├── repositorios/
│       │   ├── datosSemilla.ts
│       │   ├── feria.repositorio.ts
│       │   └── pedidos.repositorio.ts
│       ├── rutas/
│       │   ├── pedidos.rutas.ts
│       │   └── pedidos.rutas.test.ts
│       ├── servicios/
│       │   └── pedidos.servicio.ts
│       ├── tipos/
│       │   ├── dominio.tipos.ts
│       │   └── pedidos.tipos.ts
│       ├── validaciones/
│       │   └── pedidos.validaciones.ts
│       └── ventas/
│           ├── ventas.rutas.ts
│           ├── ventas.rutas.test.ts
│           └── ventas.servicio.ts
└── web/
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── vitest.config.ts
    └── src/
        ├── App.tsx
        ├── App.module.css
        ├── css-modules.d.ts
        ├── globales.css
        ├── hooks.ts
        ├── main.tsx
        ├── store.ts
        ├── types.ts
        ├── api/
        │   └── cliente.ts
        ├── auth/
        │   ├── authSlice.ts
        │   ├── PantallaAcceso.tsx
        │   ├── PantallaAcceso.module.css
        │   └── PantallaAcceso.test.tsx
        ├── carrito/
        │   ├── calcularTotal.ts
        │   └── calcularTotal.test.ts
        ├── catalogo/
        │   ├── Catalogo.tsx
        │   ├── Catalogo.module.css
        │   ├── catalogoSlice.ts
        │   ├── TarjetaProducto.tsx
        │   ├── TarjetaProducto.module.css
        │   └── TarjetaProducto.test.tsx
        ├── comprador/
        │   ├── VistaComprador.tsx
        │   ├── VistaComprador.module.css
        │   └── VistaComprador.test.tsx
        └── cooperativa/
            ├── GestionPedidos.tsx
            ├── GestionPedidos.module.css
            ├── GestionPedidos.test.tsx
            ├── GestionProductos.tsx
            ├── GestionProductos.module.css
            ├── PanelVentas.tsx
            ├── PanelVentas.module.css
            ├── PanelVentas.test.tsx
            ├── VistaCooperativa.tsx
            └── VistaCooperativa.module.css
```

---

## 7. Próximos pasos (fuera del alcance del MVP)

Las siguientes capacidades quedan explícitamente fuera del alcance de RF1–RF5 y se contemplan para iteraciones posteriores:

- **Pagos en línea:** integración con pasarelas de pago y conciliación automática de cobros.
- **Envíos con seguimiento:** cálculo de costos logísticos, etiquetas de despacho y trazabilidad en tiempo real.
- **Notificaciones:** avisos por correo electrónico, WhatsApp o push ante cambios de estado de pedidos y alertas de bajo stock.
- **Aplicación móvil nativa:** experiencia offline-first en Android/iOS para ferias con baja conectividad.
