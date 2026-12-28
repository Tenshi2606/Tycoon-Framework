# Architecture Decision Records (ADR)

| Campo | Valor |
|---|---|
| Estado | Proposed (el proceso de ADR lo pidió el usuario; pendiente de su revisión) |
| Propósito | Registrar decisiones arquitectónicas importantes, sus alternativas y consecuencias. |
| Alcance | Decisiones que afectan a más de un documento, a contratos públicos o a la forma de usar GDevelop. |

## Cuándo escribir un ADR

- Elegir entre alternativas técnicas con consecuencias duraderas.
- Cambiar un contrato público usado por más de un módulo.
- Añadir o fusionar un módulo, o una capa.
- Revertir o sustituir un ADR anterior.

## Reglas

- Archivo `ADR-NNNN-titulo-corto.md` a partir de [ADR-0000-plantilla.md](ADR-0000-plantilla.md). Numeración correlativa; nunca se reutiliza un número.
- Estados: Draft → Proposed → Accepted / Approved → Deprecated (o Rejected si se descarta).
- Un ADR **Approved** no se edita en lo sustancial: se crea uno nuevo que lo sustituye y el viejo pasa a Deprecated con enlace.
- Solo el usuario aprueba. Un ADR que depende de una POC no puede aprobarse hasta que la POC lo confirme.
- **Accepted**: decisión técnica tomada por Claude con autoridad delegada por el usuario (Fase 3, decisiones internas reversibles). Está en vigor y se implementa; el usuario puede revertirla o aprobarla.

## Índice

| ADR | Título | Estado | Validación pendiente |
|---|---|---|---|
| [0001](ADR-0001-decisiones-base-confirmadas.md) | Decisiones base confirmadas por el usuario | Approved | — |
| [0002](ADR-0002-arquitectura-en-capas.md) | Arquitectura en cinco capas | Proposed | Revisión del usuario |
| [0003](ADR-0003-modulo-como-extension.md) | Módulos como unidades lógicas con contrato en extensiones de eventos; cableado explícito | Proposed | POC-01 (incluye D-02 y D-04) |
| [0004](ADR-0004-comunicacion-commands-queries-events.md) | Commands/Queries síncronos, Events por cola con doble buffer | Proposed | POC-01, POC-03 |
| [0005](ADR-0005-datos-separados-por-tipo.md) | Separación Definitions/Configuration/State/Save/Presentation e IDs | Proposed | Revisión del usuario |
| [0006](ADR-0006-persistencia-por-snapshots.md) | Guardado propio por snapshots JSON versionados en Storage | Proposed | POC-06 |
| [0007](ADR-0007-reloj-centralizado.md) | Reloj centralizado con ticks fijos y acumulador | Proposed | POC-04 (incluye D-07) |
| [0008](ADR-0008-cuadricula-y-ocupacion.md) | Cuadrícula lógica propia; movimiento libre en espacio mundo | Proposed | POC-05 |
| [0009](ADR-0009-navegacion-por-cuadricula.md) | Navegación con pathfinding por cuadrícula alineado | Proposed | POC-05 |
| [0010](ADR-0010-proyecto-multiarchivo-y-git.md) | Proyecto multiarchivo, fuera de OneDrive, con Git (secuencia respaldo → traslado → Git → multiarchivo) | Proposed | Acción del usuario + POC-08 |
| [0011](ADR-0011-politica-javascript.md) | JavaScript solo en funciones de extensión y justificado | Deprecated (0016) | — |
| [0012](ADR-0012-idioma-identificadores-y-documentacion.md) | Inglés para identificadores técnicos, español para documentación | Approved | — |
| [0013](ADR-0013-una-extension-por-modulo.md) | Una extensión por módulo; Core en `TF_Core` (cierra D-02) | Deprecated (0016) | — |
| [0014](ADR-0014-estado-en-variables-de-extension.md) | Estado de cada módulo en las variables globales de su extensión (cierra D-04) | Deprecated (0016) | — |
| [0015](ADR-0015-perfil-como-variable-global.md) | Perfil de juego como variable global estructurada | Deprecated (0016) | — |
| [0016](ADR-0016-modulos-en-archivos-javascript.md) | Framework en archivos JavaScript cargados por una extensión, y datos en JSON | Accepted | Vista previa desde el editor; exportación de escritorio |
| [0017](ADR-0017-dueno-como-empleado.md) | El dueño es un empleado con papel propio | Accepted | — |
| [0018](ADR-0018-economia-por-modulos.md) | Economía viva repartida en módulos opcionales | Accepted | Equilibrio jugando |
| [0019](ADR-0019-cinematicas-como-datos.md) | Cinemáticas como datos | Accepted | Vista previa del editor |
