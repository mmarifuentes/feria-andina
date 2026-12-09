import { useState, type FormEvent } from "react";
import { useAppDispatch, useAppSelector } from "../hooks.js";
import { iniciarSesion, limpiarErrorAuth } from "./authSlice.js";
import estilos from "./PantallaAcceso.module.css";

interface AccesoRapido {
  readonly etiqueta: string;
  readonly detalle: string;
  readonly email: string;
  readonly clave: string;
}

const ACCESOS_RAPIDOS: readonly AccesoRapido[] = [
  {
    etiqueta: "Entrar como Cooperativa «Manos de la Quebrada»",
    detalle: "coop1@feriaandina.ar · Cooperativa #1",
    email: "coop1@feriaandina.ar",
    clave: "feria2026",
  },
  {
    etiqueta: "Entrar como Comprador",
    detalle: "comprador@feriaandina.ar · Catálogo y pedidos",
    email: "comprador@feriaandina.ar",
    clave: "feria2026",
  },
];

/**
 * Pantalla de acceso simple con formulario y accesos rápidos de prueba (RF1).
 */
export function PantallaAcceso() {
  const dispatch = useAppDispatch();
  const estadoAuth = useAppSelector((state) => state.auth.estado);
  const errorAuth = useAppSelector((state) => state.auth.error);

  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  const cargando = estadoAuth === "cargando";

  function manejarEnvio(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault();
    setErrorLocal(null);

    const emailLimpio = email.trim();
    if (emailLimpio.length === 0 || clave.trim().length === 0) {
      setErrorLocal("Ingresá tu email y tu clave para continuar.");
      return;
    }

    void dispatch(iniciarSesion({ email: emailLimpio, clave }));
  }

  function manejarAccesoRapido(acceso: AccesoRapido): void {
    setErrorLocal(null);
    dispatch(limpiarErrorAuth());
    setEmail(acceso.email);
    setClave(acceso.clave);
    void dispatch(iniciarSesion({ email: acceso.email, clave: acceso.clave }));
  }

  const mensajeError = errorLocal ?? errorAuth;

  return (
    <main className={estilos.pagina}>
      <section className={estilos.tarjeta} aria-labelledby="titulo-acceso">
        <header className={estilos.encabezado}>
          <span className={estilos.marca}>Feria Andina</span>
          <h1 id="titulo-acceso" className={estilos.titulo}>
            Ingreso a la plataforma
          </h1>
          <p className={estilos.subtitulo}>
            Accedé como cooperativa productora o como comprador.
          </p>
        </header>

        {mensajeError !== null && (
          <p className={estilos.alertaError} role="alert">
            {mensajeError}
          </p>
        )}

        <form className={estilos.formulario} onSubmit={manejarEnvio} noValidate>
          <div className={estilos.campo}>
            <label htmlFor="acceso-email" className={estilos.etiqueta}>
              Email
            </label>
            <input
              id="acceso-email"
              name="email"
              type="email"
              autoComplete="username"
              className={estilos.entrada}
              value={email}
              onChange={(evento) => setEmail(evento.target.value)}
              placeholder="usuario@feriaandina.ar"
              disabled={cargando}
            />
          </div>

          <div className={estilos.campo}>
            <label htmlFor="acceso-clave" className={estilos.etiqueta}>
              Clave
            </label>
            <input
              id="acceso-clave"
              name="clave"
              type="password"
              autoComplete="current-password"
              className={estilos.entrada}
              value={clave}
              onChange={(evento) => setClave(evento.target.value)}
              placeholder="Ingresá tu clave"
              disabled={cargando}
            />
          </div>

          <button
            type="submit"
            className={estilos.botonPrimario}
            disabled={cargando}
          >
            {cargando ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>

        <div className={estilos.divisor}>Accesos rápidos de prueba</div>

        <div className={estilos.accesosRapidos}>
          {ACCESOS_RAPIDOS.map((acceso) => (
            <button
              key={acceso.email}
              type="button"
              className={estilos.botonRapido}
              disabled={cargando}
              onClick={() => manejarAccesoRapido(acceso)}
            >
              <span className={estilos.tituloRapido}>{acceso.etiqueta}</span>
              <span className={estilos.detalleRapido}>{acceso.detalle}</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
