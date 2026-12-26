# Documentación del Tycoon Framework

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Propósito | Índice y convenciones de la documentación. |
| Alcance | Carpeta `docs/`. |

## Estructura

| Carpeta / documento | Contenido | Estado |
|---|---|---|
| [00-vision/vision-y-alcance.md](00-vision/vision-y-alcance.md) | Qué es el framework, objetivos y no objetivos | Proposed |
| [01-investigacion/gdevelop-capacidades.md](01-investigacion/gdevelop-capacidades.md) | Capacidades reales de GDevelop con fuentes y etiquetas | Draft |
| [02-arquitectura/arquitectura-general.md](02-arquitectura/arquitectura-general.md) | Capas, materialización en GDevelop, flujo de fotograma | Proposed |
| [02-arquitectura/implementacion-js.md](02-arquitectura/implementacion-js.md) | **Lo que existe hoy**: carpetas, módulos, contratos y guardado. Manda sobre el resto de `02` a `05` | Draft |
| [02-arquitectura/core.md](02-arquitectura/core.md) | Servicios del Core | Proposed |
| [02-arquitectura/modulos.md](02-arquitectura/modulos.md) | Catálogo de módulos, dependencias, fichas | Proposed |
| [02-arquitectura/contratos.md](02-arquitectura/contratos.md) | Commands, Queries, Events, Results | Proposed |
| [03-estandares/datos-y-estado.md](03-estandares/datos-y-estado.md) | Tipos de datos, IDs, nombres, validación | Proposed |
| [04-sistemas/simulacion-y-reloj.md](04-sistemas/simulacion-y-reloj.md) | Reloj, ticks, calendario | Proposed |
| [04-sistemas/mundo-y-construccion.md](04-sistemas/mundo-y-construccion.md) | Cuadrícula, ocupación, colocación | Proposed |
| [04-sistemas/npc-y-navegacion.md](04-sistemas/npc-y-navegacion.md) | Navegación, FSM, reservas | Proposed |
| [04-sistemas/persistencia.md](04-sistemas/persistencia.md) | Guardado, versionado, migraciones | Proposed |
| [04-sistemas/assets.md](04-sistemas/assets.md) | Asset Registry | Proposed |
| [05-perfiles/perfiles-de-juego.md](05-perfiles/perfiles-de-juego.md) | Perfil de juego y contenido | Proposed |
| [05-perfiles/bar-simulator.md](05-perfiles/bar-simulator.md) | Juego de ejemplo: cómo se juega, contenido y recursos que faltan | Draft |
| [06-proceso/metodologia.md](06-proceso/metodologia.md) | Tareas, alcance, Git | Proposed |
| [06-proceso/validacion.md](06-proceso/validacion.md) | Niveles de validación y POC | Proposed |
| [06-proceso/roadmap.md](06-proceso/roadmap.md) | Fases | Proposed |
| [06-proceso/pendientes-y-riesgos.md](06-proceso/pendientes-y-riesgos.md) | Decisiones abiertas y riesgos | Draft |
| [06-proceso/guia-claude-code.md](06-proceso/guia-claude-code.md) | Cómo trabaja Claude Code aquí | Proposed |
| [06-proceso/auditoria-fase2.md](06-proceso/auditoria-fase2.md) | Auditoría de la Fase 1: hallazgos y correcciones | Draft |
| [06-proceso/auditoria-lost-signal.md](06-proceso/auditoria-lost-signal.md) | Qué se aprovecha de Lost Signal y qué no | Draft |
| [poc/POC-01-modularidad.md](poc/POC-01-modularidad.md) | Diseño de la prueba de modularidad (no ejecutada) | Planned |
| [poc/POC-01-guia-ejecucion.md](poc/POC-01-guia-ejecucion.md) | Guía manual de ejecución (Windows, GDevelop 5.6.289) | Planned |
| [poc/POC-01-hoja-de-resultados.md](poc/POC-01-hoja-de-resultados.md) | Hoja de resultados para completar y devolver | Planned |
| [08-guias/anadir-contenido.md](08-guias/anadir-contenido.md) | **Añadir productos, muebles, clientes, empleados, mejoras, objetivos, idiomas, dibujos y sonidos** | Draft |
| [08-guias/crear-un-modulo.md](08-guias/crear-un-modulo.md) | **Añadir una regla nueva** en JavaScript | Draft |
| [08-guias/uso-del-framework.md](08-guias/uso-del-framework.md) | Etapa A en eventos (ya quitada del proyecto; solo histórico) | Deprecated |
| [07-adr/](07-adr/README.md) | Architecture Decision Records | ver índice |
| [plantillas/](plantillas/) | Plantillas de tarea, documento, módulo y POC | — |

Carpetas que se crearán cuando hagan falta: `docs/tareas/` (fichas de tarea). `docs/poc/` contiene diseños e informes de las POC.

## Convenciones

- Cada documento empieza con una tabla de Estado, Propósito y Alcance, y termina con "Relacionado".
- Estados: Draft, Proposed, Approved, Deprecated. Solo el usuario aprueba.
- Etiquetas para afirmaciones sobre GDevelop: **[DOC]** documentado oficialmente, **[PROBADO]** comprobado con prueba, **[PROPUESTA]** decisión nuestra, **[HIPÓTESIS]** pendiente de validar.
- Una decisión se describe en un solo lugar; los demás documentos enlazan.
- Idioma: documentación en español; identificadores técnicos en inglés ([ADR-0012](07-adr/ADR-0012-idioma-identificadores-y-documentacion.md), Approved).
