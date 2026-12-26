# Arquitectura implementada (JavaScript)

| Campo | Valor |
|---|---|
| Estado | Draft (implementada en v0.4.0) |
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
5. Lo que el jugador elige al crear la partida llega a los módulos en `m.setup`.
6. Cada fotograma, el reloj convierte el tiempo real en ticks fijos. Los módulos solo cuentan ticks.

Pantallas: `Intro`, `Menu` (con las partidas guardadas y la creación del negocio) y `Game`. F3 abre el diagnóstico con módulos activos, errores y avisos.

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
| World | Terreno, celdas ocupadas y caminos | ninguno | AddArea, Occupy, Release | Rects, Inside, Door, At, Blocked, Rev, Reachable, Touchable, Nearest, Path |
| Economy | Dinero | ninguno | Credit, Debit | Cash |
| Building | Muebles: colocar, mover, girar, vender y qué aportan | World, Economy | Place, Move, Remove, SetLocked | Objects, Get, Cells, Footprint, Seats, Stations, Storages, With, Sum, Refund, Locked |
| Expansion | Terreno que se compra | World, Economy | Buy | Owned, ForSale, CanBuy, Outdoor |
| Inventory | Existencias y capacidad | Building (opcional) | Add, Remove | Count, Has, Used, Capacity |
| Suppliers | Pedidos con entrega, cajas y reposición por mínimo | Economy, Inventory, Clock | Buy, SetRule, PickUp, Store | Boxes, Incoming, Rule, Cost, CanBuy |
| Production | Recetas y ocupación de estaciones | Clock, Building, Inventory | Start, Clear | Jobs, CanStart, InStock, FreeStations, Menu |
| Menu | Precio y disponibilidad de cada receta | Production | SetPrice, SetEnabled | List, Enabled, Price, Value |
| Orders | Vida de un pedido | Production | Create, Prepare, PickUp, Serve, Cancel | List, Get |
| Agents | Personajes que caminan | World, Clock | Spawn, MoveTo, Stop, Remove | List, Get, IsAt |
| Customers | Llegada, paciencia, pago y reputación | Clock, World, Building, Agents, Production, Orders, Economy | SetOpen, AddReputation | List, Seat, Count, Reputation |
| Cleaning | Asientos sucios | Building | Clean | Dirty, IsDirty |
| Employees | Personal, encargos, energía, experiencia, salarios y zonas | Clock, World, Economy, Agents | Hire, Join, Fire, SetZone, SetAuto, Assign, Walk, Train | List, Slots, Staff, Wages, Skill, TrainCost, Covers |
| Owner | Papel del jugador: dueño que trabaja o solo dirección | Employees, Economy | Order, Walk | Role, Id |
| Company | Nombre, logo, color, dificultad y estilos de suelo y pared | Economy | SetIdentity, SetStyle | Info, CanStyle |
| Weather | Tiempo, estaciones y sus efectos | Clock | ninguno | Now, Next, Left, Def, Season |
| Boosts | Efectos que duran unos días | ninguno | Add | List, Has |
| Campaigns | Publicidad de pago | Economy, Boosts | Start | CanStart |
| Incidents | Sucesos al azar con decisiones | Clock, Economy | Choose | Pending |
| Research | Puntos que desbloquean contenido | ninguno | AddPoints, Unlock | Points, Done, CanUnlock |
| Loans | Un préstamo con cuota diaria | Economy | Take, Repay | Current, CanTake |
| Contracts | Encargos con plazo y premio | Economy | Accept | Offers, Active |
| Trends | Receta de moda | Production | ninguno | Recipe, Left, Factor |
| Upgrades | Mejoras permanentes | Economy | Buy | Level, Cost, CanBuy |
| Progression | Experiencia, niveles y bloqueo de contenido | ninguno | AddXp | Level, Xp, Range |
| Objectives | Objetivos con premio | Economy | ninguno | Active, Done |
| Business | Abrir, cerrar y fin de jornada | Clock, Building, Production, Customers, Economy | Open, Close | Phase |
| Statistics | Resumen de cada día | ninguno (escucha eventos) | ninguno | Today, History |

Se puede desactivar en el perfil cualquier módulo que otro activo no necesite. Las pruebas juegan una jornada sin cada uno de ellos.

### Personajes que no se quedan atrapados

- Construir falla con `ERR_BLOCKS_PATH` si un asiento, estación, almacén o sofá deja de ser accesible.
- Al cambiar el terreno, cada personaje comprueba su camino y busca otro si está cortado.
- Quien queda encerrado pasa a la celda libre más cercana y se publica `Agents.Rescued`.
- Un cliente que ya no puede llegar a su asiento se va; no bloquea el cierre.

Una prueba coloca muebles al azar con clientes y personal dentro y comprueba que la jornada termina.

Facilities no es un módulo: las estaciones, asientos y almacenes son campos de cada mueble, y separarlo solo añadía llamadas.

### Piezas para ampliar sin tocar módulos

| Pieza | Qué hace | Dónde |
|---|---|---|
| Valor mejorable, `TF.stat` | Lo que una mejora puede cambiar, como la velocidad al preparar. El dueño lo lee con `m.bonus` | Cada módulo registra los suyos |
| Bloqueo, `m.addGate` | Devuelve `''` o el código del motivo. Los demás preguntan con `m.blocked(def)` o `m.allowed(def)` | `progression.js`, `research.js` |
| Efecto temporal, `Boosts.Add` | Cambia valores mejorables durante unos días | `campaigns.js`, `incidents.js` |
| Efecto visual | Una entrada de `vfx` unida a un evento en `eventVfx` del perfil | `src/presentation/vfx.js` |
| Tarea, `TF.task` | Algo que sabe hacer el personal | `tasks.js` |
| Panel, `TF.panel` | Una pestaña del juego | `src/presentation/panels/` |

## 5. Guardado

- Hay tres huecos; el perfil cambia el número en `create.slots`. El primero usa el archivo de siempre.
- Se guarda al terminar cada jornada y desde el menú de pausa. Se puede guardar con clientes dentro.
- Cada módulo guarda su versión. Al cambiar la forma de su estado se sube `version` y se añade una migración.
- Una partida dañada o de una versión más nueva se rechaza sin tocar la actual.
- Si una partida contiene muebles o clientes que ya no existen, se quitan solo esos.

## 6. Dibujos (Asset Registry)

El ID de un dibujo es el nombre de una animación del objeto global `TF_Art`. El código nunca usa rutas. Un ID sin animación muestra `missing`, un cuadro llamativo, y queda en el diagnóstico.

## 7. Límites actuales

- Los paneles son independientes, pero `game.js` da por hecho un negocio que abre y cierra. Un tycoon distinto, como una fábrica, necesita su propia pantalla en `src/presentation/`.
- La zona de un empleado es un solo rectángulo.
- Con el local abierto se puede colocar, pero no mover ni vender.
- Los muros separan zonas y guían el paso, pero no crean habitaciones con reglas propias.
- El clima y los efectos son iguales en todo el local, salvo que con mal tiempo nadie se sienta en las zonas al aire libre.
- Los personajes no se esquivan entre sí.
- La interfaz se maneja con ratón y teclado. No se ha probado en móvil.

## Relacionado
[ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md) · [ADR-0017](../07-adr/ADR-0017-dueno-como-empleado.md) · [Bar Simulator](../05-perfiles/bar-simulator.md) · [Auditoría de Lost Signal](../06-proceso/auditoria-lost-signal.md)
