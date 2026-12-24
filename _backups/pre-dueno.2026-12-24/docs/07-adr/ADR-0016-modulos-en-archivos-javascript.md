# ADR-0016: Framework en archivos JavaScript cargados por una extensión, y datos en JSON

| Campo | Valor |
|---|---|
| Estado | Accepted (JavaScript como tecnología principal lo pidió el usuario el 2026-12-24; la forma concreta es decisión técnica delegada y revisable) |
| Fecha | 2026-12-24 |
| Sustituye a | [ADR-0011](ADR-0011-politica-javascript.md), [ADR-0013](ADR-0013-una-extension-por-modulo.md), [ADR-0014](ADR-0014-estado-en-variables-de-extension.md) y [ADR-0015](ADR-0015-perfil-como-variable-global.md) para todo el código nuevo. Cierra D-01 |
| Validación | Hecha: exportación con GDevelop 5.7.290 y partida jugada en el navegador. Pendiente: vista previa desde el editor y exportación de escritorio |

## Contexto
- El usuario pidió JavaScript como tecnología principal y poder ampliar el framework sin depender de Claude.
- Lost Signal guarda todo su JavaScript dentro del JSON del proyecto: unos 9,5 MB, con librerías partidas en trozos. Es difícil de leer, comparar y probar.
- GDevelop permite que una extensión cargue archivos `.js` del proyecto (sección "Extra source files", marcada como **experimental**) [PROBADO en 5.7.290].
- El runtime lee recursos JSON con `getJsonManager().loadJson` [PROBADO en 5.7.290].

## Opciones consideradas
1. **JavaScript incrustado en eventos**, como Lost Signal. Sin archivos sueltos, pero no se puede probar fuera del motor.
2. **Una extensión por módulo**, como la Etapa A. Cada módulo nuevo exige varias funciones y cableado a mano.
3. **Archivos `.js` cargados por una sola extensión.** Se editan y se prueban sin motor.

## Decisión
- Opción 3. La extensión `TycoonFramework` carga los archivos de `src/` en orden y ofrece tres funciones: `Run`, `Command` y `QueryNumber`.
- Cada módulo es un archivo que llama a `TF.module({...})` y declara sus dependencias. El kernel calcula el orden de arranque.
- El estado de cada módulo vive en su contexto (`m.state`) y se guarda como JSON con versión propia.
- Perfil, contenido, textos y sonidos son archivos JSON de `content/`.
- `src/core` y `src/modules` no usan el motor. Solo `src/presentation` conoce GDevelop.

## Consecuencias
- Las reglas se prueban en segundos con `tools\run.cmd test`.
- Añadir un archivo `.js` exige registrarlo en la extensión. `tools\run.cmd validate` avisa si falta.
- Cada escena necesita la acción `TycoonFramework::Run`: si la extensión no se usa, GDevelop no exporta los archivos.
- "Extra source files" es experimental y podría cambiar. Alternativa: pegar los mismos archivos en funciones JavaScript de la extensión, sin tocar los módulos.
- La Etapa A en eventos (`TF_Core`, `TF_Wiring`, `TF_Demo` y los ejemplos) sigue en el proyecto, pero lo nuevo no la usa.

## Relacionado
[Arquitectura implementada](../02-arquitectura/implementacion-js.md) · [Crear un módulo](../08-guias/crear-un-modulo.md)
