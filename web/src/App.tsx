import { useMemo } from "react";
import { cerrarSesion } from "./auth/authSlice.js";
import { PantallaAcceso } from "./auth/PantallaAcceso.js";
import { VistaComprador } from "./comprador/VistaComprador.js";
import { VistaCooperativa } from "./cooperativa/VistaCooperativa.js";
import { useAppDispatch, useAppSelector } from "./hooks.js";
import type { SesionCabeceras } from "./types.js";
import estilos from "./App.module.css";

/**
 * Componente raíz de Feria Andina.
 *
 * Renderiza la pantalla de acceso cuando no hay sesión activa y, tras autenticar,
 * muestra únicamente la interfaz correspondiente al rol (`cooperativa` o `comprador`).
 */
export function App() {
  const dispatch = useAppDispatch();
  const usuario = useAppSelector((state) => state.auth.usuario);

  const sesionComprador = useMemo<SesionCabeceras>(
    () => ({ rol: "comprador", cooperativaId: null }),
    [],
  );

  if (usuario === null) {
    return <PantallaAcceso />;
  }

  const etiquetaRol =
    usuario.rol === "cooperativa"
      ? `Cooperativa #${usuario.cooperativaId ?? ""}`
      : "Comprador";

  return (
    <div className={estilos.aplicacion}>
      <header className={estilos.cabecera}>
        <div className={estilos.cabeceraContenido}>
          <div className={estilos.marcaBloque}>
            <h1 className={estilos.marca}>Feria Andina</h1>
          </div>

          <div className={estilos.infoUsuario}>
            <p className={estilos.textoUsuario}>
              <span className={estilos.nombreUsuario}>{usuario.nombre}</span> ·{" "}
              {etiquetaRol}
            </p>
            <button
              type="button"
              className={estilos.botonSalir}
              onClick={() => dispatch(cerrarSesion())}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className={estilos.contenidoPrincipal}>
        {usuario.rol === "comprador" ? (
          <VistaComprador sesion={sesionComprador} />
        ) : usuario.cooperativaId !== null ? (
          <VistaCooperativa cooperativaId={usuario.cooperativaId} />
        ) : null}
      </main>
    </div>
  );
}
