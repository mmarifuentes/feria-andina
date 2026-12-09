import { useMemo, useState } from "react";
import type { SesionCabeceras } from "../types.js";
import { GestionPedidos } from "./GestionPedidos.js";
import { GestionProductos } from "./GestionProductos.js";
import { PanelVentas } from "./PanelVentas.js";
import estilos from "./VistaCooperativa.module.css";

type PestanaCooperativa = "productos" | "pedidos" | "ventas";

interface PropiedadesVistaCooperativa {
  readonly cooperativaId: number;
}

/**
 * Vista principal para el rol `cooperativa` con 3 pestañas:
 * Mis Productos (RF2), Pedidos (RF4) y Panel de Ventas (RF5).
 */
export function VistaCooperativa({
  cooperativaId,
}: PropiedadesVistaCooperativa) {
  const [pestanaActiva, setPestanaActiva] =
    useState<PestanaCooperativa>("productos");

  const sesion = useMemo<SesionCabeceras>(
    () => ({
      rol: "cooperativa",
      cooperativaId,
    }),
    [cooperativaId],
  );

  return (
    <div className={estilos.contenedor}>
      <nav
        className={estilos.barraPestanas}
        role="tablist"
        aria-label="Secciones de cooperativa"
      >
        <button
          type="button"
          role="tab"
          aria-selected={pestanaActiva === "productos"}
          className={
            pestanaActiva === "productos"
              ? `${estilos.pestana} ${estilos.pestanaActiva}`
              : estilos.pestana
          }
          onClick={() => setPestanaActiva("productos")}
        >
          Mis Productos
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={pestanaActiva === "pedidos"}
          className={
            pestanaActiva === "pedidos"
              ? `${estilos.pestana} ${estilos.pestanaActiva}`
              : estilos.pestana
          }
          onClick={() => setPestanaActiva("pedidos")}
        >
          Pedidos
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={pestanaActiva === "ventas"}
          className={
            pestanaActiva === "ventas"
              ? `${estilos.pestana} ${estilos.pestanaActiva}`
              : estilos.pestana
          }
          onClick={() => setPestanaActiva("ventas")}
        >
          Panel de Ventas
        </button>
      </nav>

      <div role="tabpanel">
        {pestanaActiva === "productos" && (
          <GestionProductos sesion={sesion} cooperativaId={cooperativaId} />
        )}
        {pestanaActiva === "pedidos" && <GestionPedidos sesion={sesion} />}
        {pestanaActiva === "ventas" && <PanelVentas sesion={sesion} />}
      </div>
    </div>
  );
}
