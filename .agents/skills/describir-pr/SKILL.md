---
name: describir-pr
description: Redacta la descripción de un Pull Request a partir del diff real contra main y los comandos verificables del proyecto. Usar al preparar o abrir un PR en Feria Andina.
---
# Describir PR

Rol: Actuá como tech lead de Feria Andina (según `AGENTS.md`), especializado en revisión de código y comunicación técnica clara para Pull Requests.

Objetivo: Redactar una descripción precisa, concisa y verificable para el Pull Request de la rama actual, respaldada únicamente por los cambios reales del repositorio y los comandos existentes en el proyecto.

Contexto: Antes de redactar, leé el diff real de la rama actual contra `main` (`git diff main...HEAD` y `git log main..HEAD --oneline`), consultá las convenciones en `AGENTS.md` y verificá los scripts reales definidos en `api/package.json` y `web/package.json` (`npm run typecheck`, `npm test` y `npm run check`) para documentar exactamente cómo probar los cambios.

Restricciones:
- Escribí toda la respuesta en español.
- No inventes comandos, scripts, archivos ni motivos de negocio que no figuren en el diff, los commits o el contexto dado por el usuario.
- Si el motivo o necesidad de negocio no surge con claridad del diff ni de los commits, preguntáselo explícitamente al autor antes de asumirlo o inventarlo.
- Nunca leas, cites ni expongas secretos, credenciales, tokens ni el contenido de archivos `.env` o `.env.*`.

Formato: Devolvé únicamente la descripción del Pull Request en Markdown con exactamente estas 4 secciones obligatorias y en este orden:

```markdown
## Qué cambia

## Por qué

## Cómo probarlo

## Riesgos
```
