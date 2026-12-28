# Arquitectura implementada (JavaScript)

| Campo | Valor |
|---|---|
| Estado | Draft (implementada en v0.6.0) |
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
| World | Terreno, celdas ocupadas y caminos | ninguno | AddArea, Occupy, Release | Rects, Inside, Door, Entry, Street, Plan, At, Blocked, Rev, Reachable, Touchable, Nearest, Path |
| Economy | Dinero | ninguno | Credit, Debit | Cash |
| Building | Muebles: colocar, mover, girar, vender y qué aportan | World, Economy | Place, Move, Remove, Undo, SetLocked | Check, CanUndo, Value, Objects, Get, Cells, Footprint, Seats, Stations, Storages, With, Sum, Refund, Locked |
| Expansion | Terreno que se compra | World, Economy | Buy | Owned, ForSale, CanBuy, Outdoor |
| Inventory | Existencias y capacidad | Building (opcional) | Add, Remove | Count, Has, Used, Capacity |
| Market | Precio de compra según oferta y demanda, noticias y ciclos económicos | ninguno | Take | Factor, History, News, Cycle |
| Suppliers | Pedidos con entrega, cajas y reposición por mínimo | Economy, Inventory, Clock | Buy, SetRule, PickUp, Store | Boxes, Incoming, Rule, Cost, CanBuy |
| Production | Recetas y ocupación de estaciones | Clock, Building, Inventory | Start, Clear | Jobs, CanStart, InStock, Servings, Missing, FreeStations, Menu |
| Menu | Precio y disponibilidad de cada receta | Production | SetPrice, SetEnabled | List, Enabled, Price, Value |
| Orders | Vida de un pedido | Production | Create, Prepare, PickUp, Serve, Cancel | List, Get |
| Agents | Personajes que caminan | World, Clock | Spawn, MoveTo, Stop, Remove | List, Get, IsAt |
| Customers | Llegada, paciencia, pago y reputación | Clock, World, Building, Agents, Production, Orders, Economy | SetOpen, AddReputation | List, Seat, Count, Reputation |
| Cleaning | Asientos sucios | Building | Clean | Dirty, IsDirty |
| Demand | Clientela según hora y día, y cansancio de cada receta | Clock | ninguno | Appetite, Rate, Weekday, At, Hours |
| Rivals | Competidores que se reparten la clientela, reaccionan, quiebran y se compran | Clock, Economy, Customers | Buy | List, Share, Mine |
| Employees | Personal, encargos, energía, ánimo, rasgos, experiencia, salarios y zonas | Clock, World, Economy, Agents | Hire, Join, Fire, SetZone, SetAuto, Assign, Walk, Train, Raise | List, Slots, Staff, Wages, Skill, TrainCost, RaiseCost, Covers |
| Hiring | Candidatos con nombre, rasgos y sueldo propios | Employees, Economy | Hire, Search | List, SearchCost |
| Owner | Papel del jugador: dueño que trabaja o solo dirección | Employees, Economy | Order, Walk | Role, Id |
| Company | Nombre, logo, color, dificultad y estilos de suelo y pared | Economy | SetIdentity, SetStyle | Info, CanStyle |
| Weather | Tiempo, estaciones y sus efectos | Clock | ninguno | Now, Next, Left, Def, Season |
| Lighting | Luz del cielo, del local y de cada lámpara, y si un sitio resulta agradable | Clock | ninguno | Sky, Base, Sources, At, Comfort |
| Boosts | Efectos que duran unos días | ninguno | Add | List, Has |
| Campaigns | Publicidad de pago | Economy, Boosts | Start | CanStart |
| Incidents | Sucesos al azar con decisiones | Clock, Economy | Choose | Pending |
| Research | Puntos que desbloquean contenido | ninguno | AddPoints, Unlock | Points, Done, CanUnlock |
| Finance | Alquiler, luz, impuestos y deuda de lo que no se pudo pagar | Clock, Economy | ninguno | Rent, Power, Tax, Debt |
| Loans | Un préstamo con cuota diaria | Economy | Take, Repay | Current, CanTake |
| Contracts | Encargos con plazo y premio | Economy | Accept | Offers, Active |
| Trends | Receta de moda | Production | ninguno | Recipe, Left, Factor |
| Upgrades | Mejoras permanentes | Economy | Buy | Level, Cost, CanBuy |
| Progression | Experiencia, niveles y bloqueo de contenido | ninguno | AddXp | Level, Xp, Range |
| Objectives | Objetivos con premio | Economy | ninguno | Active, Done |
| Achievements | Metas para toda la partida, seguidas todas a la vez | ninguno | ninguno | Active, Done |
| Regulars | Clientes fieles con nombre, favorita y propina propia | Customers | ninguno | List, Get, Tip, Levels |
| Cinematics | Qué cinemáticas toca ver y cuáles se han visto | ninguno | Play, Finish | Pending, Seen |
| Business | Abrir, cerrar y fin de jornada | Clock, Building, Production, Customers, Economy | Open, Close | Phase |
| Statistics | Resumen de cada día | ninguno (escucha eventos) | ninguno | Today, History |

Se puede desactivar en el perfil cualquier módulo que otro activo no necesite. Las pruebas juegan una jornada sin cada uno de ellos.

### Personajes que no se quedan atrapados

- Construir falla con `ERR_BLOCKS_PATH` si una estación, un almacén o un sofá deja de ser accesible.
- De cada mesa basta con un asiento accesible. Los que quedan sin paso, por ejemplo contra la pared, no se usan. Con el local abierto no se puede cerrar el paso a un asiento que ya se usaba.
- `Building.Check` prueba una colocación sin cambiar nada y dice qué asientos servirían. Lo usa la silueta al construir.
- Al cambiar el terreno, cada personaje comprueba su camino y busca otro si está cortado.
- Quien queda encerrado pasa a la celda libre más cercana y se publica `Agents.Rescued`.
- Un cliente que ya no puede llegar a su asiento se va; no bloquea el cierre.

### El edificio y la calle

- `World` añade unas celdas de calle delante de la puerta (`porch`). La gente aparece en `World.Entry`, entra y sale andando. Nadie construye en ellas.
- `presentation/shell.js` dibuja muros, ventanas y puerta a partir del terreno, también al ampliar. La puerta se abre cuando alguien se acerca: solo es dibujo.
- Los peatones de la acera son decoración y no son clientes.
- `presentation/scenery.js` dibuja el barrio: calzada, acera de enfrente, casas y plantas. El reparto depende solo de la celda y deja libre el local; no tiene reglas ni se guarda.

Una prueba coloca muebles al azar con clientes y personal dentro y comprueba que la jornada termina.

Facilities no es un módulo: las estaciones, asientos y almacenes son campos de cada mueble, y separarlo solo añadía llamadas.

### Cómo encaja la economía

- **Oferta:** comprar baja las existencias del mercado y sube el precio. Cada día se recupera una parte. Una noticia, la estación o el tiempo cambian cuánto hay.
- **Demanda:** los clientes llegan según la hora, el día de la semana y los rivales. Una receta que se vende mucho cansa y se pide menos. Cada cliente tiene un presupuesto.
- **Competencia:** la clientela se reparte según calidad y precio. Un rival baja precios, hace promociones o mejora según le va, y cierra si pierde dinero.
- **Cuentas:** al cerrar se pagan sueldos, alquiler, luz y préstamo; cada siete días, impuestos sobre el beneficio. La caja nunca baja de cero: lo que falta pasa a deuda, que crece y quita reputación.

Motivos y alternativas: [ADR-0018](../07-adr/ADR-0018-economia-por-modulos.md).

### Piezas para ampliar sin tocar módulos

| Pieza | Qué hace | Dónde |
|---|---|---|
| Valor mejorable, `TF.stat` | Lo que una mejora puede cambiar, como la velocidad al preparar. El dueño lo lee con `m.bonus` | Cada módulo registra los suyos |
| Bloqueo, `m.addGate` | Devuelve `''` o el código del motivo. Los demás preguntan con `m.blocked(def)` o `m.allowed(def)` | `progression.js`, `research.js` |
| Efecto temporal, `Boosts.Add` | Cambia valores mejorables durante unos días | `campaigns.js`, `incidents.js` |
| Efecto visual | Una entrada de `vfx` unida a un evento en `eventVfx` del perfil | `src/presentation/vfx.js` |
| Tarea, `TF.task` | Algo que sabe hacer el personal | `tasks.js` |
| Cinemática | Una entrada de `cinematics` unida a un evento | `cinematics.js`, `src/presentation/movie.js` |
| Panel, `TF.panel` | Una pestaña del juego | `src/presentation/panels/` |

### Pantalla y móvil

- El alto lógico es fijo (720, o 440 en pantallas pequeñas) y el ancho se adapta. `ui.compact` indica pantalla pequeña y `ui.touch` que se juega con el dedo. El jugador puede forzar el tamaño en Opciones.
- Un botón solo se activa si la pulsación empieza y acaba dentro. Mantener el dedo enseña la ayuda. Dos dedos mueven y acercan la cámara.
- Con el dedo, colocar un mueble pide confirmar; los muros se pintan arrastrando.
- En vertical se pide girar el móvil. Al dejar la aplicación se guarda la partida.
- `lights.js` dibuja la luz en un lienzo pequeño que multiplica los colores. Se quita en Opciones.

## 5. Guardado

- Hay tres huecos; el perfil cambia el número en `create.slots`. El primero usa el archivo de siempre.
- Se guarda al terminar cada jornada, desde el menú de pausa y al ocultar la aplicación. Se puede guardar con clientes dentro.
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
- El control táctil se ha probado en un navegador con toques simulados, no en un teléfono. No se puede jugar en vertical.
- La luz no la tapan los muros.
- Los rivales son números: no tienen local ni clientes que se vean.

## Relacionado
[ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md) · [ADR-0017](../07-adr/ADR-0017-dueno-como-empleado.md) · [ADR-0018](../07-adr/ADR-0018-economia-por-modulos.md) · [ADR-0019](../07-adr/ADR-0019-cinematicas-como-datos.md) · [Bar Simulator](../05-perfiles/bar-simulator.md) · [Auditoría de Lost Signal](../06-proceso/auditoria-lost-signal.md)
