# Catálogo de módulos compartidos

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Propósito | Definir granularidad, responsabilidades, estado, dependencias y contratos de cada módulo. |
| Alcance | Módulos opcionales reutilizables. El Core está en [core.md](core.md). Los nombres de commands/queries/events son **propuestas** de contrato; se congelan al implementar cada módulo. |

## 1. Criterios de granularidad

Un conjunto de reglas es un módulo propio solo si cumple **las tres**:
1. Posee estado mutable propio que otros no deben tocar.
2. Al menos un tipo de juego razonable podría **no** necesitarlo.
3. Su contrato público es pequeño (≈ ≤ 10 commands + queries).

Evaluación de la lista inicial:

| Candidato | Decisión | Motivo |
|---|---|---|
| Inventory | **Módulo** | Estado claro (existencias), opcional en algunos juegos |
| Economy | **Módulo** | Dinero y transacciones; casi universal pero no obligatorio en un sandbox |
| Customers | **Módulo** | Flujo de clientes, paciencia, satisfacción |
| Orders | **Módulo** | Ciclo de vida del pedido, separable de quién lo produce |
| Production | **Módulo** | Recetas y transformación en estaciones |
| Employees | **Módulo** | Contratación, salarios, asignación de tareas |
| Building | **Módulo** | Modo construcción, catálogo de colocables, colocación/retirada |
| Progression | **Módulo**, absorbe *Research* | Niveles, XP y desbloqueos; la investigación es un árbol de desbloqueos con coste y tiempo → feature opcional de Progression, no módulo aparte |
| Suppliers | **Módulo tardío** | Compra de stock con entrega diferida; útil pero no necesario para el primer juego mínimo |
| Quests | **Módulo** renombrado a *Objectives* | Objetivos/retos con condiciones sobre estadísticas |
| Research | **Fusionado** en Progression | Evita duplicar el concepto de "desbloqueo" |
| Statistics | **Módulo** | Contadores e históricos de solo lectura alimentados por eventos |
| CalendarEvents | **Módulo tardío** | Modificadores programados (rush hour, festivos). El *mecanismo* de programar por fecha vive en Clock |
| *Facilities* (nuevo) | **Módulo** | Estaciones/instalaciones de uso (mesa, caja, cama, estantería), sus **slots** y **reservas**. Separado de Building: Building coloca cosas; Facilities gestiona su uso |
| *Agents* (nuevo) | **Módulo** | Base común de NPC: navegación, máquina de estados ligera, necesidades simples. Customers y Employees lo usan; evita duplicar movimiento y FSM |

## 2. Manifiesto de módulo

> **Implementación (Fase 3):** hoy el manifiesto son las acciones `Register` (id, versión y `RequireModule` por dependencia), `Init` y `Tick` de cada extensión de módulo, más su entrada en `TF_Profile`. Plantilla y procedimiento: [guía § 4](../08-guias/uso-del-framework.md#4-añadir-un-módulo-nuevo).

Cada módulo declara un manifiesto en datos (formato concreto en [estándares](../03-estandares/datos-y-estado.md)):

| Campo | Ejemplo | Uso |
|---|---|---|
| `id` | `Economy` | Identificador PascalCase único |
| `contractVersion` | `1` | Se incrementa al romper el contrato público |
| `stateVersion` | `1` | Versión del formato de su estado guardado |
| `requires` | `[]` | Módulos obligatorios |
| `optional` | `["Statistics"]` | Integraciones que usa si están activas |
| `tickEvery` | `1` | Frecuencia en ticks de simulación |
| `configSchema` | ver docs del módulo | Claves de configuración y valores por defecto |

## 3. Grafo de dependencias (obligatorias)

```
Nivel 0  Core (todos dependen implícitamente)
Nivel 1  Sin dependencias obligatorias:
         Economy   Inventory   Building   Facilities   Agents
         Statistics   Orders   Progression   CalendarEvents
Nivel 2  Production ──────────► Inventory, Facilities
         Customers ───────────► Agents, Facilities
         Employees ───────────► Agents, Facilities
         Suppliers ───────────► Economy, Inventory
         Objectives ──────────► Statistics
```

Nivel = 1 + el mayor nivel de sus dependencias obligatorias (los niveles se recalculan al cambiar una dependencia). Un módulo solo puede depender obligatoriamente de módulos de nivel inferior. Las integraciones **opcionales** se resuelven escuchando eventos o comprobando `Core.IsModuleActive(id)` antes de un command. No hay ciclos por construcción; Boot lo verifica igualmente.

> Building **no** depende de Facilities ni al revés: cuando Building coloca un objeto cuya definición tiene sección `facility`, emite `Building.Placed`; Facilities, si está activo, lo escucha y crea la estación. Así un juego puede tener construcción sin estaciones o estaciones predefinidas sin modo construcción.

## 4. Fichas de módulo

Formato: **Responsabilidad · Problemas que resuelve · Estado · Consume · Produce · Requiere · Opcional · Contrato · Activación · Reutilización**.

### Economy
- **Responsabilidad:** saldo de monedas, transacciones con motivo, precios base desde definiciones.
- **Resuelve:** un único lugar donde cambia el dinero; trazabilidad.
- **Estado:** saldos por moneda, libro de transacciones recientes (acotado).
- **Consume:** definiciones `currency.*`; config: moneda principal, saldo inicial, permitir negativo.
- **Produce:** `Economy.BalanceChanged`, `Economy.TransactionRejected`.
- **Requiere:** — · **Opcional:** Statistics.
- **Contrato:** `Economy.Credit(currency, amount, reason)`, `Economy.Debit(...)` → Result `ERR_INSUFFICIENT_FUNDS`; queries `Balance(currency)`, `CanAfford(currency, amount)`.
- **Activación:** perfil `Economy.enabled`.
- **Reutilización:** todos los juegos de negocio.

### Inventory
- **Responsabilidad:** contenedores de ítems con capacidad (almacén, estantería, mochila de empleado).
- **Estado:** contenedores (`containerId` → ítems y cantidades, capacidad).
- **Consume:** definiciones `item.*`, `container.*`.
- **Produce:** `Inventory.ItemAdded`, `Inventory.ItemRemoved`, `Inventory.StockLow`.
- **Requiere:** — · **Opcional:** Statistics.
- **Contrato:** `CreateContainer`, `Add(containerId, itemId, qty)`, `Remove(...)`, `Transfer(from, to, itemId, qty)`; queries `Count`, `HasSpace`.
- **Reutilización:** tiendas, bares, restaurantes, hoteles (suministros).

### Building
- **Responsabilidad:** modo construcción, catálogo de colocables, validación y colocación/retirada sobre la cuadrícula, venta/devolución.
- **Estado:** colocables existentes (`EntityId`, `defId`, celda, rotación).
- **Consume:** definiciones `placeable.*` (footprint, rotaciones permitidas, coste, zonas válidas); World para ocupación.
- **Produce:** `Building.Placed`, `Building.Removed`, `Building.PlacementRejected`.
- **Requiere:** — (World es Core) · **Opcional:** Economy (cobrar coste), Progression (filtrar desbloqueados).
- **Contrato:** `BeginPlacement(defId)`, `Rotate()`, `ConfirmPlacement(cell)`, `Remove(entityId)`; query `CanPlace(defId, cell, rotation)`.

### Facilities
- **Responsabilidad:** estaciones de uso (puntos de interacción), sus slots, colas y **reservas**.
- **Estado:** estaciones (`EntityId`, tipo, slots, estado operativo), reservas (`slot → agentId`, caducidad).
- **Consume:** sección `facility` de la definición del colocable (tipos de servicio, nº de slots, puntos de uso relativos).
- **Produce:** `Facilities.Reserved`, `Facilities.Released`, `Facilities.ReservationExpired`.
- **Requiere:** — · **Opcional:** Building (escuchar `Building.Placed/Removed`).
- **Contrato:** `Register(entityId, facilityDefId)`, `Reserve(serviceType, agentId)` → `OK` con `LastResultValue()` = `reservationId`, o `ERR_NO_FACILITY`; `Release(reservationId)`; queries `ReservationFacility(reservationId)`, `ReservationSlot(reservationId)`, `FindAvailable(serviceType)` (un resultado escalar, ver [contratos § 8](contratos.md#8-límites-de-las-funciones-de-gdevelop-fase-2)).

### Agents
- **Responsabilidad:** ciclo de vida del NPC genérico, peticiones de navegación (cola con presupuesto), máquina de estados ligera dirigida por datos.
- **Estado:** agentes (`EntityId`, arquetipo, estado FSM, objetivo, temporizadores).
- **Consume:** definiciones `agent.*` (velocidad, sprite lógico, FSM por arquetipo).
- **Produce:** `Agents.Arrived`, `Agents.PathFailed`, `Agents.StateChanged`.
- **Requiere:** — · **Opcional:** —.
- **Contrato:** `Spawn(archetypeId, cell)`, `Despawn(id)`, `MoveTo(id, cell)`, `SetState(id, state)`; queries `State(id)`, `IsAt(id, cell)`.
- Detalle en [NPC y navegación](../04-sistemas/npc-y-navegacion.md).

### Customers
- **Responsabilidad:** llegada de clientes (tasa por hora del calendario), necesidades/peticiones, paciencia, satisfacción y salida.
- **Estado:** clientes activos y su progreso; reputación agregada.
- **Consume:** definiciones `customer.*` (arquetipos, peticiones posibles, paciencia).
- **Produce:** `Customers.Arrived`, `Customers.Served`, `Customers.LeftUnhappy`.
- **Requiere:** Agents, Facilities · **Opcional:** Orders (pedir), Economy (pagar), Statistics.
- **Contrato:** `SetSpawnEnabled(bool)`; queries `ActiveCount()`, `Reputation()`.

### Orders
- **Responsabilidad:** ciclo de vida de un pedido: `Requested → Accepted → InProgress → Ready → Delivered | Failed`.
- **Estado:** pedidos (`orderId`, solicitante, líneas, estado, plazos).
- **Consume:** definiciones `orderable.*` (o referencias a `item`/`recipe`).
- **Produce:** `Orders.Created`, `Orders.StatusChanged`, `Orders.Expired`.
- **Requiere:** — · **Opcional:** Production (avanzar a `Ready`), Economy (cobro al entregar).
- **Contrato:** `Create(requesterId, lines)`, `Accept(orderId, workerId)`, `MarkReady`, `Deliver`, `Cancel`; queries `Status(orderId)`, `NextPending(filter)`.

### Production
- **Responsabilidad:** transformar entradas en salidas mediante recetas en estaciones durante un tiempo simulado.
- **Estado:** trabajos de producción en curso (estación, receta, progreso).
- **Consume:** definiciones `recipe.*`; Inventory para entradas/salidas; Facilities para estaciones.
- **Produce:** `Production.Started`, `Production.Completed`, `Production.Blocked`.
- **Requiere:** Inventory, Facilities · **Opcional:** Orders, Employees (velocidad por habilidad).

### Employees
- **Responsabilidad:** contratar/despedir, salarios, turnos, asignación de tareas genéricas a empleados.
- **Estado:** empleados, rol, turno, tarea actual, habilidades.
- **Consume:** definiciones `role.*`, `task.*`.
- **Produce:** `Employees.Hired`, `Employees.TaskAssigned`, `Employees.WagesDue`.
- **Requiere:** Agents, Facilities · **Opcional:** Economy (salarios), Orders/Production (fuentes de tareas).

### Suppliers (tardío)
- **Responsabilidad:** catálogo de proveedores, pedidos de compra con entrega diferida.
- **Requiere:** Economy, Inventory.

### Progression (incluye Research como feature)
- **Responsabilidad:** XP/niveles, desbloqueos de definiciones, árbol de investigación opcional.
- **Estado:** nivel, XP, conjunto de desbloqueos, investigación en curso.
- **Consume:** definiciones `level.*`, `unlock.*`, `research.*`.
- **Produce:** `Progression.LevelUp`, `Progression.Unlocked`.
- **Requiere:** — · **Opcional:** Economy (coste de investigación), Statistics.
- **Contrato:** `GrantXp(amount, reason)`, `Unlock(unlockId)`, `StartResearch(researchId)`; query `IsUnlocked(defId)`.

### Objectives
- **Responsabilidad:** objetivos y retos con condiciones sobre estadísticas y recompensas.
- **Requiere:** Statistics · **Opcional:** Economy/Progression (recompensas).

### Statistics
- **Responsabilidad:** contadores, acumulados por día y series históricas cortas, alimentados **solo** por eventos.
- **Estado:** contadores por clave (`stat.*`), históricos por día.
- **Requiere:** — · Escucha eventos de cualquier módulo activo según su configuración.

### CalendarEvents (tardío)
- **Responsabilidad:** activar modificadores en fechas/horas (eventos especiales) usando la programación de Clock.
- **Requiere:** — · **Opcional:** cualquiera que acepte modificadores.

## 5. Solapes revisados

| Posible solape | Resolución |
|---|---|
| Building vs Facilities | Building = existencia física en la cuadrícula; Facilities = uso y reservas |
| Agents vs Customers/Employees | Agents = movimiento y FSM genérica; los otros = reglas de negocio de cada tipo |
| Orders vs Production | Orders = qué se pidió y su estado; Production = cómo se fabrica |
| Statistics vs Progression/Objectives | Statistics solo cuenta; los demás interpretan |
| Clock vs CalendarEvents | Clock programa; CalendarEvents decide qué pasa en esas fechas |

## Relacionado

- [Contratos](contratos.md) · [Perfiles](../05-perfiles/perfiles-de-juego.md) · [Plantilla de módulo](../plantillas/modulo.md)
