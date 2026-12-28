# Simulación y reloj

| Campo | Valor |
|---|---|
| Estado | Proposed (POC-04 pendiente; valores temporales abiertos en D-07) |
| Propósito | Definir un reloj único con pausa, velocidades, calendario y frecuencias por sistema. |
| Alcance | Servicio Clock del Core y su relación con la presentación. |

## 1. Tres tiempos distintos

| Tiempo | Fuente | Se detiene en pausa | Se acelera | Uso |
|---|---|---|---|---|
| **Tiempo real** | Reloj del sistema (`Time(...)` [DOC]) | No | No | Marcas de guardado, sesiones |
| **Tiempo de renderizado** | `TimeDelta()` por fotograma [DOC] | No (la UI sigue animándose) | No | Animaciones de UI, cámara, input |
| **Tiempo de simulación** | Clock | Sí | Sí | Toda regla de negocio: producción, paciencia, salarios, llegadas |

Ningún módulo usa `TimeDelta()`, temporizadores de escena/objeto ni `Wait` para reglas de negocio. Todos leen el Clock.

## 2. Cuatro parámetros independientes (D-07)

El reloj separa cuatro conceptos que no deben mezclarse. Cada uno se configura por separado y ninguno tiene valor definitivo hasta POC-04 (D-07 abierta). **Los valores de la columna "Ejemplo" son ilustrativos.**

| Concepto | Qué controla | Claves (perfil) | Ejemplo | Lo consume |
|---|---|---|---|---|
| **Frecuencia de actualización** | Cada cuánto tiempo simulado avanza un paso discreto, y cada cuántos pasos se actualiza cada sistema | `tickSeconds`, `maxTicksPerFrame`; `tickEvery` por módulo | `0.25`, `8`, `1` | Clock, bucle de módulos |
| **Escala de simulación** | Cuánto tiempo simulado pasa por segundo real (pausa y aceleración) | `speeds` | `[0, 1, 2, 4]` | Clock |
| **Resolución del calendario** | Cuánto tiempo de juego representa el tiempo simulado y cuál es la unidad mínima del calendario | `gameMinutesPerSimSecond`, `calendar` | `1`, `{ "startDay": 1, "dayStartHour": 8, "daysPerWeek": 7 }` | Calendario, programaciones |
| **Actualización visual** | Movimiento y animación de instancias, por fotograma, acompañando la escala de simulación | escala de tiempo de la capa `World` (o velocidad de agentes, alternativa) | — | Presentación (§ 6) |

Consecuencias de la separación:
- Cambiar la velocidad (escala) no cambia el tamaño del tick: solo cuántos ticks se ejecutan por fotograma.
- Cambiar la resolución del calendario no cambia la frecuencia de los sistemas (un día de juego puede durar más o menos ticks).
- La actualización visual nunca decide resultados de simulación (§ 6).

## 3. Modelo: ticks fijos con acumulador [PROPUESTA]

Algoritmo por fotograma:
```
simDelta   = TimeDelta() × speed            (0 si pausa)
accum     += simDelta
ticks      = floor(accum / tickSeconds), como máximo maxTicksPerFrame
accum     -= ticks × tickSeconds
si se alcanzó el tope → descartar el exceso del acumulador y registrar aviso ("simulación saturada")
para cada tick: tick += 1; simTime += tickSeconds; actualizar calendario; ejecutar módulos (ver arquitectura § flujo)
```

Por qué ticks fijos y no `TimeDelta` directo:
- Resultados iguales a velocidad x1 y x4 (mismos pasos, solo más por fotograma).
- Permite frecuencias por sistema y presupuestos.
- Pausa trivial: 0 ticks.

`TimeDelta()` respeta la escala de tiempo de escena [DOC]. El framework **no cambia la escala de tiempo de la escena** (mantenerla en 1) para que UI y cámara no se vean afectadas. Por eso la velocidad se aplica en el Clock.

## 4. Frecuencias por sistema

- Cada módulo declara `tickEvery` (manifiesto). `tickEvery: 4` con `tickSeconds: 0.25` = una actualización por segundo simulado.
- Para repartir carga, el Clock puede desfasar módulos con la misma frecuencia (`tick % tickEvery == offset`). Offset por defecto 0.
- Sistemas que procesan muchas entidades pueden además repartir entidades entre ticks (p. ej. 1/4 de los clientes cada tick). Decisión de cada módulo, documentada en su ficha.

## 5. Calendario

- Derivado del tiempo de simulación: `minuto`, `hora`, `día`, `díaDeLaSemana`; opcional `temporada`.
- Eventos del Clock: `Clock.HourChanged`, `Clock.DayStarted`, `Clock.DayEnded`.
- **Programación**: `Clock.ScheduleAt(dayOffset, hour, minute, key)` emite `Clock.Scheduled` con `key` cuando llega el momento. CalendarEvents y otros módulos lo usan; no implementan sus propios relojes.
- Horarios de apertura/cierre son reglas de módulo o perfil, no del Clock.

## 6. Presentación y velocidad

- La simulación avanza a saltos de tick, pero las instancias se mueven cada fotograma. Para que los NPC se muevan más rápido a x2/x4, la propuesta es ajustar la **escala de tiempo de la capa `World`** (`ChangeLayerTimeScale` [DOC]) al multiplicador actual, dejando la capa `UI` en 1.
- **HIPÓTESIS (POC-04):** que el comportamiento de pathfinding y las animaciones de las instancias de una capa respeten la escala de tiempo de esa capa. Si no se cumple, alternativa: escalar la velocidad máxima de los agentes según la velocidad del reloj.
- Coherencia: la llegada de un NPC a su destino (evento de presentación) se traduce a un command/evento de simulación en el siguiente tick. La simulación nunca depende de la posición exacta en píxeles, solo de "ha llegado / no ha llegado".

## 7. Estado del Clock que se guarda

`tick`, `simTime`, calendario actual, velocidad elegida (opcional: al cargar se puede forzar pausa), programaciones pendientes. El acumulador **no** se guarda.

## 8. Riesgos

| Riesgo | Mitigación |
|---|---|
| Saturación a x4 con muchos agentes | `maxTicksPerFrame`, frecuencias, perfiles de rendimiento (ver [validación](../06-proceso/validacion.md)) |
| Movimiento visual desincronizado a alta velocidad | POC-04; la simulación solo usa "llegó/no llegó" |
| Módulos que usan temporizadores del motor por comodidad | Prohibido en [CLAUDE.md](../../CLAUDE.md); revisión en cada tarea |

## Relacionado

- [Arquitectura § flujo](../02-arquitectura/arquitectura-general.md#3-flujo-de-un-fotograma-propuesta) · [ADR-0007](../07-adr/ADR-0007-reloj-centralizado.md) · [NPC](npc-y-navegacion.md)
