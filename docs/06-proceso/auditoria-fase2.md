# Auditoría documental de la Fase 2

| Campo | Valor |
|---|---|
| Estado | Draft |
| Propósito | Registrar los problemas concretos encontrados al auditar la documentación de la Fase 1 y qué se hizo con cada uno. |
| Alcance | Arquitectura, Core, módulos, contratos, datos, reloj, persistencia, perfiles, ADR y riesgos. No es una reescritura: solo se tocó lo listado. |
| Fecha | 2026-12-11 |

## Cambios realizados

| # | Hallazgo | Tipo | Evidencia | Corrección |
|---|---|---|---|---|
| A-1 | El orden de ejecución tenía **dos fuentes de verdad**: `initOrder` en el perfil y el orden físico de las llamadas en `TF_Loop`. No se pueden iterar módulos por nombre, así que el bucle necesita una llamada explícita por módulo | Contradicción | E-5; no hay llamada dinámica a funciones [HIPÓTESIS] | El orden lo fija `TF_Wiring`/`TF_Loop`; Boot lo **verifica** contra `requires`; se elimina `initOrder` del perfil ([core § 3](../02-arquitectura/core.md#3-boot), [arquitectura § 3](../02-arquitectura/arquitectura-general.md#3-flujo-de-un-fotograma-propuesta), [perfiles](../05-perfiles/perfiles-de-juego.md)) |
| A-2 | El grafo de módulos situaba módulos **sin dependencias** en niveles 2 y 3 (Orders, Progression, CalendarEvents) | Dependencia incorrecta | Lectura del propio catálogo | Niveles recalculados ([módulos § 3](../02-arquitectura/modulos.md#3-grafo-de-dependencias-obligatorias)); ningún módulo supera el nivel 2 |
| A-3 | `Facilities.Reserve` prometía devolver `facilityId` **y** `slot`, pero un Result solo lleva un código y un valor numérico; además una función devuelve un único escalar (E-7) | Contradicción | [contratos § 5](../02-arquitectura/contratos.md#5-results), E-7 | `Reserve` devuelve `reservationId`; estación y slot por queries ([módulos](../02-arquitectura/modulos.md#facilities), [NPC § 4](../04-sistemas/npc-y-navegacion.md)) |
| A-4 | Los contratos no declaraban los límites de las funciones: retornos escalares, parámetros explícitos, guard por función y ciclo de vida no apagable | Decisión sin justificar | E-3, E-5, E-7 | Nueva [contratos § 8](../02-arquitectura/contratos.md#8-límites-de-las-funciones-de-gdevelop-fase-2) |
| A-5 | La investigación daba como [HIPÓTESIS] cosas ya verificables en la documentación oficial y el código (orden de ciclo de vida, acceso a variables del proyecto) | Afirmación sin respaldar | Código y foro oficial | Nueva [investigación § 1b](../01-investigacion/gdevelop-capacidades.md#1b-extensiones-hallazgos-verificados-en-la-fase-2); el estado de D-04 sigue Abierta |
| A-6 | La alternativa "globales prefijadas" de D-04 no mencionaba que las funciones no leen variables del proyecto (E-3) | Riesgo omitido | E-3 | Anotado en [datos § 6](../03-estandares/datos-y-estado.md#6-estado-en-tiempo-de-ejecución), ADR-0003 y D-04; POC-01 la prueba con parámetros de variable |
| A-7 | Las definiciones se describían como "de solo lectura" sin aclarar que GDevelop no lo impone | Afirmación imprecisa | — | Aclarado como convención ([datos § 1](../03-estandares/datos-y-estado.md#1-cinco-tipos-de-datos)) |

## Observaciones sin cambio (a revisar antes de la Fase 3)

| # | Observación | Por qué no se cambia ahora |
|---|---|---|
| O-1 | El registro `Entities` (`EntityId → {kind, owner, defId}`) duplica información que ya tienen los módulos dueños; podría reducirse a un contador de IDs | Depende de cómo se comunique `DestroyEntity` (POC-03); sin evidencia, se mantiene |
| O-2 | El campo `data` (estructura) de los eventos del Bus puede ser innecesario si basta `entityId`, `defId` y `value`; una estructura obliga a serializar (E-7) | Se decide con POC-03 |
| O-3 | `Presentation` agrupa UI, audio y Assets; puede ser demasiado amplio | Se revisa cuando exista el primer uso real |
| O-4 | `Statistics` escucha eventos por nombre de tipo de otros módulos (acoplamiento por texto, no por código) | Es el coste asumido de las integraciones opcionales; se vigila con el validador de datos |

## Sin contradicciones detectadas en

Reloj, persistencia, ciclo de vida de las definiciones, ADR-0001/0002/0004 a 0012 (sin cambios de fondo).

## Relacionado

- [Pendientes y riesgos](pendientes-y-riesgos.md) · [POC-01](../poc/POC-01-modularidad.md)
