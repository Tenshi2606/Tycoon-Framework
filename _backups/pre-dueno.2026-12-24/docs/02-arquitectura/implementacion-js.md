# Arquitectura implementada (JavaScript)

| Campo | Valor |
|---|---|
| Estado | Draft (implementada en v0.3.0) |
| Propósito | Describir lo que existe hoy: dónde está cada cosa, qué hace cada módulo y cómo se comunican. |
| Alcance | `src/`, `content/`, `assets/`, `tools/` y la extensión `TycoonFramework`. Si otro documento de `docs/02` a `docs/05` lo contradice, manda este. |

## 1. Dónde está cada cosa

| Carpeta | Contiene | Se toca para |
|---|---|---|
| `src/core/` | Kernel, validación de contenido, idiomas, reloj, mundo | Casi nunca |
| `src/modules/` | Reglas de gestión reutilizables | [Crear un módulo](../08-guias/crear-un-modulo.md) |
| `src/presentation/` | Pantallas, dibujo, sonido y guardado en disco | Cambiar la interfaz |
| `content/framework/` | Textos y sonidos comunes a cualquier juego | Textos de menús y errores |
| `content/bar/` | Perfil y contenido de Bar Simulator | [Añadir contenido](../08-guias/anadir-contenido.md) |
| `assets/` | Dibujos, sonidos, fuente e intro | Cambiar recursos |
| `tools/` | Validador, pruebas, registro de archivos nuevos y generador de placeholders | Comprobar cambios |

Las capas van en un solo sentido: `presentation` usa los módulos, los módulos usan el core y ninguno conoce el bar.

## 2. Arranque

1. La escena llama cada fotograma a `TycoonFramework::Run(perfil, pantalla)`.
2. `runner.js` lee el perfil y sus JSON. Si algo está mal, muestra el error en pantalla.
3. `TF.createApp` ordena los módulos por dependencias. Rechaza módulos que faltan y ciclos.
4. Cada módulo crea su estado y arranca.
5. Cada fotograma, el reloj convierte el tiempo real en ticks fijos. Los módulos solo cuentan ticks.

Pantallas: `Intro`, `Menu` y `Game`. F3 abre el diagnóstico con módulos activos, errores y avisos.

## 3. Comunicación

| Tipo | Uso | Ejemplo |
|---|---|---|
| Command | Pide un cambio al dueño y devuelve `{ ok, code, value }` | `Economy.Debit` |
| Query | Lee sin cambiar nada | `Economy.Cash` |
| Event | Avisa de algo ocurrido; se entrega en el tick siguiente | `Orders.Served` |

Un módulo que usa otro sin declararlo en `requires` u `optional` provoca un error en el diagnóstico.

## 4. Módulos

| Módulo | Responsabilidad | Necesita | Commands | Queries |
|---|---|---|---|---|
| Clock | Velocidad, pausa, día y hora | ninguno | SetSpeed, StartCalendar, StopCalendar, NextDay | Speed, Speeds, TicksPerSecond, Day, Minute, Ticks |
| World | Terreno, celdas ocupadas y caminos | ninguno | AddArea, Occupy, Release | Rects, Inside, Door, At, Path |
| Economy | Dinero | ninguno | Credit, Debit | Cash |
| Building | Muebles: colocar, mover, girar, vender y qué aportan | World, Economy | Place, Move, Remove, SetLocked | Objects, Get, Cells, Footprint, Seats, Stations, Storages, Sum, Refund, Locked |
| Expansion | Terreno que se compra | World, Economy | Buy | Owned, ForSale, CanBuy |
| Inventory | Existencias y capacidad | Building (opcional) | Add, Remove | Count, Has, Used, Capacity |
| Suppliers | Pedidos con entrega, cajas y reposición por mínimo | Economy, Inventory, Clock | Buy, SetRule, PickUp, Store | Boxes, Incoming, Rule, Cost, CanBuy |
| Production | Recetas y ocupación de estaciones | Clock, Building, Inventory | Start, Clear | Jobs, CanStart, InStock, FreeStations, Menu |
| Menu | Precio y disponibilidad de cada receta | Production | SetPrice, SetEnabled | List, Enabled, Price, Value |
| Orders | Vida de un pedido | Production | Create, Prepare, PickUp, Serve, Cancel | List, Get |
| Agents | Personajes que caminan | World, Clock | Spawn, MoveTo, Stop, Remove | List, Get |
| Customers | Llegada, paciencia, pago y reputación | Clock, World, Building, Agents, Production, Orders, Economy | SetOpen | List, Seat, Count, Reputation |
| Cleaning | Asientos sucios | Building | Clean | Dirty, IsDirty |
| Employees | Personal, salarios, zonas y reparto de tareas | Clock, World, Economy, Agents | Hire, Fire, SetZone | List, Slots, Wages |
| Upgrades | Mejoras permanentes | Economy | Buy | Level, Cost, CanBuy |
| Progression | Experiencia, niveles y bloqueo de contenido | ninguno | AddXp | Level, Xp, Range |
| Objectives | Objetivos con premio | Economy | ninguno | Active, Done |
| Business | Abrir, cerrar y fin de jornada | Clock, Building, Production, Customers, Economy | Open, Close | Phase |
| Statistics | Resumen de cada día | ninguno (escucha eventos) | ninguno | Today, History |

Expansion, Menu, Cleaning, Employees, Upgrades, Progression, Objectives y Statistics se pueden desactivar en el perfil. Las pruebas comprueban la jornada sin cada uno.

Facilities no es un módulo: las estaciones, asientos y almacenes son campos de cada mueble, y separarlo solo añadía llamadas.

### Piezas para ampliar sin tocar módulos

| Pieza | Qué hace | Dónde |
|---|---|---|
| Valor mejorable, `TF.stat` | Lo que una mejora puede cambiar, como la velocidad al preparar. El dueño lo lee con `m.bonus` | Cada módulo registra los suyos |
| Bloqueo, `m.addGate` | Decide si una definición está disponible. Los demás preguntan con `m.allowed(def)` | `progression.js` |
| Tarea, `TF.task` | Algo que sabe hacer el personal | `tasks.js` |
| Panel, `TF.panel` | Una pestaña del juego | `src/presentation/panels/` |

## 5. Guardado

- Se guarda al terminar cada jornada y desde el menú de pausa. Se puede guardar con clientes dentro.
- Cada módulo guarda su versión. Al cambiar la forma de su estado se sube `version` y se añade una migración.
- Una partida dañada o de una versión más nueva se rechaza sin tocar la actual.
- Si una partida contiene muebles o clientes que ya no existen, se quitan solo esos.

## 6. Dibujos (Asset Registry)

El ID de un dibujo es el nombre de una animación del objeto global `TF_Art`. El código nunca usa rutas. Un ID sin animación muestra `missing`, un cuadro llamativo, y queda en el diagnóstico.

## 7. Límites actuales

- Los paneles son independientes, pero `game.js` da por hecho un negocio que abre y cierra. Un tycoon distinto, como una fábrica, necesita su propia pantalla en `src/presentation/`.
- La zona de un empleado es un solo rectángulo.
- Los personajes no se esquivan entre sí.
- La interfaz se maneja con ratón y teclado. No se ha probado en móvil.

## Relacionado
[ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md) · [Bar Simulator](../05-perfiles/bar-simulator.md) · [Auditoría de Lost Signal](../06-proceso/auditoria-lost-signal.md)
