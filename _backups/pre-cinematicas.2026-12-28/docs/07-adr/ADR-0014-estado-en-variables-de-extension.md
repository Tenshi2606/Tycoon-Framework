# ADR-0014: El estado de cada módulo vive en las variables globales de su extensión

| Campo | Valor |
|---|---|
| Estado | Deprecated: sustituido por [ADR-0016](ADR-0016-modulos-en-archivos-javascript.md) para el código nuevo |
| Fecha | 2026-12-11 |
| Sustituye a / Sustituido por | Cierra D-04 |
| Validación requerida | Primera ejecución de `TF_Demo` (el estado se conserva al desactivar y reactivar un módulo, prueba T8 de la guía) |

## Contexto
- Variables **globales** de extensión: se crean al cargar el juego y duran toda la partida; las de **escena** de extensión se reinician en cada carga de escena (E-1, E-2) [DOC código 5.6.289].
- Las funciones de extensión no acceden a variables del proyecto o de escena (E-3) [DOC staff]; sí reciben variables por parámetro de tipo `variable` y pueden copiarlas a sus variables con la acción `CopyArgumentToVariable2` [DOC código: `AdvancedExtension.cpp`].
- Las expresiones (queries) no reciben variables como parámetro en el editor (E-14), así que el estado que una query lee tiene que estar dentro de la extensión.

## Opciones consideradas
1. **Variables globales de extensión (S1):** privadas por construcción, legibles por queries, sobreviven a los cambios de escena.
2. **Variables de escena de extensión (S2):** se pierden al cambiar de escena: solo sirven para estado transitorio de una escena.
3. **Globales del proyecto con prefijo (S3):** visibles para cualquiera (sin encapsulación) y las funciones solo las tocarían por parámetro.

## Decisión
- Estado de partida de un módulo: **variables globales de su extensión** (S1). Nadie más las lee ni las escribe: otros módulos y escenas usan sus funciones.
- Estado ligado a una escena concreta (por ejemplo, cachés de presentación): variables de escena de extensión (S2), documentado como tal.
- `TF_Core` guarda en las suyas el registro de módulos, el perfil copiado y el log.
- Las definiciones y la configuración entran por parámetro `variable` y se copian (ver [ADR-0015](ADR-0015-perfil-como-variable-global.md)).

## Consecuencias
- El guardado (etapa de persistencia) se hará por contrato: cada módulo expondrá exportar/importar su estado como texto JSON; `TF_Core` no leerá variables ajenas.
- Desactivar un módulo no borra su estado.
- Visibilidad en el depurador sin confirmar (E-11): el diagnóstico se hace con las expresiones de `TF_Core` y de cada módulo.

## Relacionado
[ADR-0013](ADR-0013-una-extension-por-modulo.md) · [Datos § 6](../03-estandares/datos-y-estado.md#6-estado-en-tiempo-de-ejecución)
