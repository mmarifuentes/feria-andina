import { ErrorAplicacion } from "../errores/errorAplicacion.js";
import type { RepositorioFeria } from "../repositorios/feria.repositorio.js";
import type {
  LoginEntrada,
  LoginRespuesta,
  UsuarioAutenticado,
} from "../tipos/dominio.tipos.js";

/**
 * Subconjunto del repositorio necesario para autenticar usuarios en RF1.
 */
export type RepositorioAuth = Pick<RepositorioFeria, "buscarUsuarioPorEmail">;

/**
 * Autentica un usuario de Feria Andina validando su email y clave contra el repositorio.
 *
 * @throws {ErrorAplicacion} `401` si el usuario no existe o la clave no coincide.
 */
export async function iniciarSesion(
  repositorio: RepositorioAuth,
  entrada: LoginEntrada,
): Promise<LoginRespuesta> {
  const usuario = await repositorio.buscarUsuarioPorEmail(entrada.email);

  if (!usuario || usuario.clave !== entrada.clave) {
    throw new ErrorAplicacion(401, "Credenciales inválidas");
  }

  const usuarioPublico: UsuarioAutenticado = {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol,
    cooperativaId: usuario.cooperativaId,
  };

  return { usuario: usuarioPublico };
}
