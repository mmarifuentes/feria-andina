# Comparativa M1 · calcularTotal

## Herramientas usadas
- Herramienta A: GitHub Copilot
- Herramienta B: Antigravity

## Comparación
| Criterio | GitHub Copilot | Antigravity |
|---|---|---|
| Tiempo hasta una versión aceptable | 5 minutos (incluye confirmación manual de permisos de edición y terminal) | 3 minutos (con ejecución continua del agente) |
| Correcciones necesarias | Ninguna, modificó automáticamente type: module en web/package.json | Ninguna también actualizó type: module en web/package.json |
| Tests (¿pasan? ¿cubren casos borde?) | Pasan los 3 tests y cubren exactamente los 3 casos pedidos, sin casos borde extra | Lo mismo pasan los 3 tests cubriendo los 3 casos pedidos |
| Fidelidad a AGENTS.md | Alta: código y tests en español, sin any, archivo .test.ts junto al módulo. Resolvió todo en una sola función | Muy alta: código y tests en español, tipado estricto , archivo .test.ts junto al modulo y dividió la lógica en funciones modulares |

## Qué acepté, qué corregí y por qué
- En ambas herramientas acepté la estructura de archivos (web/src/carrito/calcularTotal.ts y calcularTotal.test.ts), el uso de Number.EPSILON para evitar errores de punto flotante al redondear a 2 decimales y el cambio de "type": "module", ya que permitió que tanto npx tsc --noEmit como npx vitest run pasaran sin errores de módulos ESM. De Antigravity destaco su descomposición en funciones puras.
- No fue necesario corregir errores de compilación ni de tests porque ambas pasaron los 3 casos. Sin embargo, ninguna de las dos herramientas agregó validaciones adicionales más allá de lo pedido en el prompt, y ambas tomaron la decisión autónoma de modificar package.json para resolver la configuración nodenext de tsconfig.json.

## Un caso borde que el prompt no contemplaba
El prompt indica que descuento va de 0 a 1 y pide lanzar error si cantidad es negativa, pero no contempla qué ocurre si descuento está fuera del rango [0, 1] o si precio es negativo.
El módulo debería validarse que precio >= 0 y que descuento >= 0 y descuento <= 1, lanzando un error cuando no se cumpla.

## Para qué tarea usaría cada herramienta
- GitHub Copilot: Lo usaría para tareas del día a día como autocompletado contextual, generación de funciones aisladas, consultas rápidas sobre un archivo abierto y cambios pequeños.
- Antigravity: Lo usaría para tareas de múltiples archivos o features completas que requieren planificación, modularización y verificación automática en terminal.