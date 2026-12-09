import type {
  Cooperativa,
  ProductoRegistro,
  Usuario,
} from "../tipos/dominio.tipos.js";
import type { Pedido } from "../tipos/pedidos.tipos.js";

/**
 * Conjunto completo de datos semilla precargados en memoria para la demo del MVP.
 */
export interface DatosSemillaFeria {
  readonly usuarios: readonly Usuario[];
  readonly cooperativas: readonly Cooperativa[];
  readonly productos: readonly ProductoRegistro[];
  readonly pedidos: readonly Pedido[];
}

/**
 * Construye una copia fresca de los datos de prueba para Feria Andina:
 * - Cooperativa `1`: "Manos de la Quebrada" (con catálogo y pedidos en los 3 estados).
 * - Cooperativa `2`: "Sabores de los Valles" (cooperativa de control sin pedidos iniciales).
 * - Usuarios de demostración para cooperativa 1, cooperativa 2 y comprador.
 */
export function crearDatosSemillaFeria(): DatosSemillaFeria {
  const cooperativas: Cooperativa[] = [
    {
      id: 1,
      nombre: "Manos de la Quebrada",
      creadaEn: "2026-10-01T10:00:00.000Z",
    },
    {
      id: 2,
      nombre: "Sabores de los Valles",
      creadaEn: "2026-10-05T10:00:00.000Z",
    },
  ];

  const usuarios: Usuario[] = [
    {
      id: "usr-001",
      nombre: "Manos de la Quebrada",
      email: "coop1@feriaandina.ar",
      clave: "feria2026",
      rol: "cooperativa",
      cooperativaId: 1,
    },
    {
      id: "usr-002",
      nombre: "Sabores de los Valles",
      email: "coop2@feriaandina.ar",
      clave: "feria2026",
      rol: "cooperativa",
      cooperativaId: 2,
    },
    {
      id: "usr-003",
      nombre: "Ana Compradora",
      email: "comprador@feriaandina.ar",
      clave: "feria2026",
      rol: "comprador",
      cooperativaId: null,
    },
  ];

  const productos: ProductoRegistro[] = [
    {
      id: 10,
      cooperativaId: 1,
      nombre: "Miel de montaña",
      precio: 4500,
      stock: 15,
      categoria: "Almacén",
      activo: true,
    },
    {
      id: 11,
      cooperativaId: 1,
      nombre: "Quinoa orgánica",
      precio: 3200,
      stock: 28,
      categoria: "Granos",
      activo: true,
    },
    {
      id: 12,
      cooperativaId: 1,
      nombre: "Dulce de cayote",
      precio: 3800,
      stock: 12,
      categoria: "Dulces",
      activo: true,
    },
    {
      id: 20,
      cooperativaId: 2,
      nombre: "Queso de cabra estacionado",
      precio: 5400,
      stock: 10,
      categoria: "Lácteos",
      activo: true,
    },
    {
      id: 21,
      cooperativaId: 2,
      nombre: "Pimentón ahumado",
      precio: 2600,
      stock: 20,
      categoria: "Especias",
      activo: true,
    },
  ];

  const pedidos: Pedido[] = [
    {
      id: "ped-001",
      cooperativaId: 1,
      estado: "entregado",
      items: [
        {
          productoId: 10,
          cantidad: 2,
          precioUnitario: 4500,
          subtotal: 9000,
        },
        {
          productoId: 11,
          cantidad: 1,
          precioUnitario: 3200,
          subtotal: 3200,
        },
      ],
      total: 12200,
      creadoEn: "2026-11-18T14:30:00.000Z",
      actualizadoEn: "2026-11-20T18:00:00.000Z",
    },
    {
      id: "ped-002",
      cooperativaId: 1,
      estado: "preparado",
      items: [
        {
          productoId: 10,
          cantidad: 3,
          precioUnitario: 4500,
          subtotal: 13500,
        },
        {
          productoId: 12,
          cantidad: 1,
          precioUnitario: 3800,
          subtotal: 3800,
        },
      ],
      total: 17300,
      creadoEn: "2026-12-01T11:15:00.000Z",
      actualizadoEn: "2026-12-02T09:40:00.000Z",
    },
    {
      id: "ped-003",
      cooperativaId: 1,
      estado: "recibido",
      items: [
        {
          productoId: 11,
          cantidad: 2,
          precioUnitario: 3200,
          subtotal: 6400,
        },
      ],
      total: 6400,
      creadoEn: "2026-12-03T16:45:00.000Z",
      actualizadoEn: "2026-12-03T16:45:00.000Z",
    },
  ];

  return {
    usuarios,
    cooperativas,
    productos,
    pedidos,
  };
}
