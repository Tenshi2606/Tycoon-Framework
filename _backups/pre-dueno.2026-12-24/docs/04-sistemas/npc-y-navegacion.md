# NPC y navegación

| Campo | Valor |
|---|---|
| Estado | Proposed (POC-04 y POC-05 pendientes) |
| Propósito | Separar navegación, comportamiento y reservas para NPC escalables y simples. |
| Alcance | Módulo Agents y su relación con Facilities, Customers y Employees. |

## 1. Tres responsabilidades separadas

| Capa | Pregunta que responde | Dueño | Corre en |
|---|---|---|---|
| **Navegación** | ¿Cómo llego a ese punto? | Agents (sobre el comportamiento de pathfinding del motor) | Fotograma (motor) + cola de peticiones |
| **Comportamiento** | ¿Qué quiero hacer ahora? | Agents (FSM genérica) + Customers/Employees (reglas) | Tick de simulación |
| **Reserva** | ¿Puedo usar esa estación? ¿Me la guardan? | Facilities | Tick de simulación |

Un NPC nunca decide su objetivo mirando posiciones de otros sprites, y la navegación nunca decide a dónde ir.

## 2. Navegación [PROPUESTA — ADR-0009]

**Motor:** comportamiento **Pathfinding (grid-based)** [DOC] con:
- Celda virtual = `cellSize` de World (o `cellSize / 2` si POC-05 muestra que hace falta más precisión), *grid offset* = origen de World [DOC] → navegación alineada con la construcción.
- Diagonales activadas y suavizado por defecto [DOC] para un movimiento "libre" visualmente.
- Colocables con **Obstacle for pathfinding** infranqueable [DOC]; suelos con coste (p. ej. césped) mediante obstáculos con coste si se necesita.

**Reglas de uso (de la documentación):**
- "Move to a position" **una vez** por destino, nunca cada fotograma [DOC].
- Llegada por condición "Destination reached" [DOC] → Agents publica `Agents.Arrived`.
- Ruta imposible → `Agents.PathFailed` (detección exacta del fallo: HIPÓTESIS, verificar en la referencia del comportamiento durante POC-05).

**Presupuesto:** Agents mantiene una **cola de peticiones de ruta** y lanza como máximo `pathRequestsPerFrame` (config, p. ej. 4) por fotograma. Evita picos cuando muchos NPC eligen destino a la vez.

**Alternativa:** navmesh [DOC] si los obstáculos por caja envolvente resultan demasiado toscos. Contra: reconstrucción del navmesh al mover/crear obstáculos puede saltar fotogramas [DOC], relevante en modo construcción.

**Destinos:** siempre celdas o puntos de uso de una estación (convertidos a mundo con `World.CellCenterX/Y`).

## 3. Comportamiento: FSM ligera dirigida por datos

- Cada arquetipo (`agent.customer_basic`, `agent.employee_basic`) define una **máquina de estados pequeña** en datos: estados, transición por defecto y tiempo máximo en cada estado.
- Los **efectos** de cada estado (pedir, pagar, cocinar) los aporta el módulo de negocio (Customers/Employees), no Agents.
- Ejemplo genérico (no de bar):

```
Arriving → SeekingService → Queuing → UsingService → Leaving → (Despawn)
                 │ no hay servicio        │ paciencia agotada
                 └────────────► Leaving ◄─┘
```

- Sin planificadores, árboles de comportamiento ni sistemas de utilidad hasta que un juego lo justifique (ADR).

## 4. Reservas (Facilities)

- `Facilities.Reserve(serviceType, agentId)` busca una estación activa con slot libre y la reserva; devuelve `OK` con `reservationId` (en `LastResultValue()`) o `ERR_NO_FACILITY`. La estación y el slot se consultan con `ReservationFacility(id)` y `ReservationSlot(id)`.
- Las reservas tienen **caducidad** en ticks; si el agente no llega a tiempo, `Facilities.ReservationExpired`.
- Liberación obligatoria en: uso terminado, agente destruido (`Core.EntityDestroyed`), estación retirada (`Building.Removed`).
- Colas: Facilities puede mantener una cola de espera por estación (lista de agentIds) con puntos de cola definidos en datos.

Separar reservas de navegación evita el clásico error de dos NPC usando la misma silla.

## 5. Rendimiento y escalado

| Medida | Por qué |
|---|---|
| Decisiones en ticks con `tickEvery` > 1 y reparto de agentes entre ticks | Menos trabajo por fotograma |
| Cola de rutas con presupuesto | Pathfinding es costoso [DOC] |
| Desactivar comportamientos que no se usan | Recomendación oficial [DOC] |
| Tope de agentes simultáneos por perfil (`maxAgents`) | Límite controlado, sobre todo en móvil |
| Medir con el profiler [DOC] 25 / 50 / 100 agentes | Ver POC-05 |

## 6. Presentación de NPC

- Una instancia por agente con `TF_EntityLink` (EntityId).
- Animación por dirección de movimiento y estado lógico; resuelta por Assets.
- Al cargar partida, los agentes se recrean desde el estado de Agents en su celda guardada y reanudan el estado FSM; la ruta en curso se **recalcula** (no se guarda).

## Relacionado

- [Mundo y construcción](mundo-y-construccion.md) · [Simulación y reloj](simulacion-y-reloj.md) · [Módulos](../02-arquitectura/modulos.md) · [ADR-0009](../07-adr/ADR-0009-navegacion-por-cuadricula.md)
