# Bitácora M2 · Diseño de la API de pedidos

## Herramienta usada
Antigravity

## Cadena de prompts

### Paso 1 · Modelo de datos
- Prompt: Actuá como arquitecto backend senior de Feria Andina. Necesito diseñar el modelo de datos para el MVP de pedidos de cooperativas (entidades: cooperativas, productos y pedidos con sus ítems y relaciones). Reglas de negocio: un pedido pertenece a una única cooperativa y solo puede incluir productos de esa cooperativa; estado inicial "pendiente" con transiciones a "preparado", "entregado" o "cancelado"; stock disponible entero >= 0 y precio unitario en pesos. Restricciones: simple para el MVP; sin pagos, envíos ni usuarios; nombres en español y tipado estricto en TypeScript. Formato: interfaces de TypeScript y explicación breve de las relaciones, listo para docs/api-pedidos.md.
- Qué revisé: Que cada pedido estuviera vinculado a una única cooperativaId, que cada ítem incluyera productoId y cantidad, y que las interfaces respetaran las convenciones en español y tipado estricto de AGENTS.md
- Qué corregí y por qué: Aprobé las interfaces propuestas (Cooperativa, Producto, ItemPedido, Pedido y EstadoPedido) y validé que ItemPedido congele el precioUnitario al momento de crear el pedido.

### Paso 2 · Contrato de endpoints
- Prompt: Actuá como arquitecto backend senior de Feria Andina. Con el modelo de datos aprobado en el paso 1, proponé el contrato REST para el MVP de pedidos (crear un pedido, consultar un pedido por id y cambiar el estado de un pedido). Indicá método HTTP, ruta, body de ejemplo, respuesta exitosa y errores posibles ({ error: string }). Restricciones: solo lo necesario para el MVP; sin pagos ni envíos; mensajes de error en español. Formato: tabla resumen en Markdown y ejemplos JSON breves para docs/api-pedidos.md.
- Qué revisé: La coherencia entre los nombres de campos del modelo aprobado y los JSON de ejemplo, y que los códigos HTTP (201, 200, 400, 404, 409) reflejaran las reglas del MVP sin incorporar pagos ni envíos.
- Qué corregí y por qué: La IA había propuesto 422 Unprocessable Entity cuando un producto pertenece a otra cooperativa; lo unifiqué en 400 Bad Request para mantener el contrato del MVP simple y consistente con la matriz de validaciones.

### Paso 3 · Estructura en Express
- Prompt: Actuá como tech lead backend de Feria Andina. Revisá el modelo de datos y el contrato REST aprobados en docs/api-pedidos.md. Con esa base, proponé la estructura de carpetas y archivos dentro de api/src/ usando Node.js, Express y TypeScript (separando tipos, rutas, controladores, servicios, validaciones y tests en Vitest). Restricciones: arquitectura simple; sin dependencias externas innecesarias; archivos y carpetas en español; tests con sufijo .test.ts junto a cada módulo. Formato: árbol de directorios en Markdown y una línea por archivo/carpeta para docs/api-pedidos.md.
- Qué revisé: Que existiera una separación clara de responsabilidades entre validación estructural de entrada (validaciones/), lógica de negocio y control de stock (servicios/), capa HTTP (controladores/ y rutas/) y pruebas unitarias, integración junto a cada módulo.
- Qué corregí y por qué: Aprobé la estructura modular propuesta porque desacopla aplicacion.ts de servidor.ts y deja el repositorio preparado para implementar los endpoints en la siguiente etapa.

### Paso 4 · Validaciones y errores
- Prompt: Actuá como desarrollador backend senior de Feria Andina. Revisá todo lo aprobado en docs/api-pedidos.md (modelo, contrato y estructura). Detallá la matriz completa de validaciones y manejo de errores para POST /api/pedidos, GET /api/pedidos/:id y PATCH /api/pedidos/:id/estado, indicando regla, capa (pedidos.validaciones.ts vs. pedidos.servicio.ts), código HTTP y mensaje { "error": string }. Restricciones: cubrir casos borde (lista vacía, cantidad <= 0, ítem duplicado, producto inexistente, producto de otra cooperativa, stock insuficiente y transición de estado inválida) usando solo los códigos 400, 404 y 409. Formato: tabla en Markdown para cerrar docs/api-pedidos.md.
- Qué revisé: Que cada error distinguiera claramente entre fallos de formato/entrada en pedidos.validaciones.ts (400) y fallos de existencia o negocio en pedidos.servicio.ts (404 por entidad inexistente, 400 por cooperativa distinta y 409 por stock insuficiente o transición inválida), además de la consistencia atómica al descontar y reponer stock.
- Qué corregí y por qué: Aprobé el desglose de mensajes específicos por cada validación 400 (en lugar de un mensaje genérico único) y la validación de :id vacío (400) en GET /api/pedidos/:id y PATCH /api/pedidos/:id/estado, agregando también ese 400 en la tabla resumen del contrato REST del Paso 2 para que todo docs/api-pedidos.md fuera consistente.

## Una decisión que tomó el equipo (y no la IA)
Aunque la IA propuso usar 422 Unprocessable Entity para rechazar pedidos que mezclaran productos de distintas cooperativas, se decidio unificar todas las validaciones de datos y reglas de composición del pedido bajo 400 Bad Request, reservando 404 únicamente para recursos inexistentes y 409 para conflictos de estado o inventario.

## Qué skill usaría más y por qué
Usaría más nuevo-endpoint, porque durante el desarrollo inicial del backend de Feria Andina (pedidos, productos y cooperativas) es la tarea más repetitiva y donde más valor aporta contar con el rol, las restricciones de AGENTS.md y el ejemplo few-shot de Vitest ya cargados.