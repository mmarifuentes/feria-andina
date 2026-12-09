import { aplicacion } from "./aplicacion.js";

/**
 * Puerto predeterminado del servidor local de desarrollo de Feria Andina.
 */
export const PUERTO_SERVIDOR = 3001;

aplicacion.listen(PUERTO_SERVIDOR, () => {
  console.log(
    `API de Feria Andina escuchando en http://localhost:${PUERTO_SERVIDOR}`,
  );
});
