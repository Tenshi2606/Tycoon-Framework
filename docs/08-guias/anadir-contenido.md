# Añadir contenido sin programar

| Campo | Valor |
|---|---|
| Estado | Draft |
| Propósito | Añadir productos, recetas, muebles, clientes, idiomas, dibujos y sonidos editando datos. |
| Alcance | `content/` y `assets/`. Los ejemplos usan el perfil `bar`. |

## Regla general

Todo tiene un ID como `item.vodka`. Ese mismo ID es la clave de su nombre en los textos y el nombre de su dibujo en `TF_Art`. No cambies un ID ya publicado: las partidas guardadas lo usan.

Después de cada cambio ejecuta en la carpeta del proyecto:

```powershell
.\tools\run.cmd validate
```

Si has añadido archivos (dibujos, sonidos, JSON o JavaScript), regístralos antes en el proyecto, con GDevelop cerrado:

```powershell
.\tools\run.cmd sync
```

`validate` dice qué falta y dónde: texto, dibujo, sonido, campo o referencia. Necesita GDevelop instalado, no Node.

## Qué editar

| Quiero añadir | Archivo de `content/bar/` | Ejemplo |
|---|---|---|
| Producto | `items.json` | `"item.vodka": { "price": 5, "pack": 5 }` |
| Receta | `recipes.json` | `"recipe.vodka_lemon": { "station": "mixer", "seconds": 5, "ingredients": { "item.vodka": 1, "item.lemon": 1 }, "price": 18 }` |
| Mueble | `placeables.json` | `"placeable.lamp": { "category": "decoration", "price": 40, "size": [1, 1], "ambience": 4 }` |
| Tipo de cliente | `customers.json` | `"customer.artist": { "weight": 2, "patience": 35, "consume": 9, "tip": 0.2, "likes": { "recipe.coffee": 3 } }` |
| Empleado | `employees.json` | `"employee.cleaner": { "hire": 40, "wage": 12, "speed": 1, "tasks": ["clean"] }` |
| Mejora | `upgrades.json` | `"upgrade.neon": { "price": 90, "max": 3, "growth": 1.5, "effects": { "customers.rate": 0.1 } }` |
| Ampliación | `areas.json` | `"area.roof": { "rect": [22, 0, 6, 8], "price": 1200, "needs": "area.terrace" }` |
| Objetivo | `objectives.json` | `"objective.beers": { "event": "Orders.Served", "match": { "recipe": "recipe.beer" }, "count": 50, "cash": 100, "xp": 20 }` |
| Papel del jugador | `roles.json`, en `roles` | `"role.partner": { "owner": true, "cash": 200, "staff": ["employee.waiter"] }` |
| Suelo o pared | `styles.json` | `"style.floor_green": { "kind": "floor", "asset": "tile.tiles", "color": "150;210;160", "price": 140 }` |
| Tiempo | `weather.json`, en `weather` | `"weather.fog": { "weight": 1, "effects": { "customers.rate": -0.1 }, "tint": "200;200;210", "tintOpacity": 60 }` |
| Efecto visual | `vfx.json` | `"vfx.bubbles": { "sprite": "fx.smoke", "count": 6, "life": [0.5, 1], "speed": [10, 30], "angle": [250, 290] }` |
| Campaña | `campaigns.json`, en `campaigns` | `"campaign.tv": { "price": 600, "days": 4, "effects": { "customers.rate": 0.6 } }` |
| Suceso | `incidents.json` | `"incident.power_cut": { "weight": 2, "options": [{ "id": "generator", "cash": -70 }, { "id": "candles", "reputation": 2 }] }` |
| Rasgo del personal | `traits.json` | `"trait.strong": { "speed": 0.1, "wage": 0.1, "against": ["trait.clumsy"] }` |
| Noticia del mercado | `market.json`, en `shocks` | `"shock.mint_plague": { "weight": 2, "days": 3, "supply": { "item.mint": 0.3 } }` |
| Ciclo económico | `market.json`, en `cycles` | `"cycle.tourism": { "weight": 2, "days": [3, 5], "effects": { "customers.rate": 0.2 } }` |
| Rival | `market.json`, en `rivals` | `"rival.pub": { "quality": 50, "price": 1.1, "cash": 500, "from": 6, "income": 40 }` |
| Logro | `achievements.json` | `"achievement.beers": { "event": "Orders.Served", "match": { "recipe": "recipe.beer" }, "count": 300, "xp": 40 }` |
| Cinemática | `cinematics.json` | Ver [Cinemáticas](#cinemáticas) |
| Investigación | `research.json` | `"research.snacks": { "cost": 25, "needs": "research.comfort" }` |

- `price` es el coste por unidad en productos y el precio de venta en recetas. `pack` es cuántas unidades se compran juntas.
- `station` une recetas y muebles: una receta solo se pide si hay un mueble con esa estación.
- Campos opcionales de un mueble: `seats` (celdas donde se sientan, desde la esquina), `station`, `storage` (capacidad extra), `ambience` (mejora la satisfacción), `rest` (energía por segundo que recupera el personal), `walkable` (se puede pasar: puertas, alfombras), `joins` (muro que se une a los demás; necesita otro dibujo llamado `<id>.top`) y `rotates` (se puede girar; necesita otro dibujo llamado `<id>.side`).
- `gaps` son las celdas del mueble que quedan libres, como las esquinas de la mesa grande. `opens` es para puertas: necesita otro dibujo llamado `<id>.closed`.
- `trim`, en un estilo de pared, es el color de los muros laterales.
- `category` crea la pestaña en Construir. Su nombre es el texto `category.<nombre>`.
- `level` y `research` funcionan en cualquier definición: no está disponible hasta ese nivel o hasta terminar esa investigación.
- `weight` es la frecuencia con la que aparece un cliente. `patience` y `consume` son segundos a velocidad x1. `tip` es la propina: 0.1 es un 10 %.
- `tasks` de un empleado va por prioridad. Existen `prepare`, `serve`, `restock` y `clean`. Descansar lo hacen todos si hay un mueble con `rest`.
- Más campos de un mueble: `light` (radio de luz en celdas), `lightColor` (como `"255;200;120"`) y `power` (gasto de luz al día).
- `spoils` en un producto es la parte que se estropea cada noche: 0.1 es un 10 %. `budget` en un cliente es lo que está dispuesto a pagar respecto al precio recomendado.
- En un rasgo, `speed`, `effort` (cansancio), `learn` y `wage` son partes: 0.1 es un 10 % más. `effects` vale para todo el local y `against` son rasgos incompatibles.
- En `supply`, 0.3 deja el 30 % de lo normal y 2 el doble. En un rival, `quality` va de 0 a 100, `price` 1 es el precio recomendado, `from` es el día en que abre e `income` lo que da cada día si lo compras.
- `growth` multiplica el precio de una mejora en cada compra. `effects` admite `customers.rate`, `customers.patience`, `ambience`, `production.speed`, `inventory.capacity`, `suppliers.discount`, `suppliers.speed`, `employees.speed`, `employees.slots`, `cleaning.dirt`, `sales.price`, `market.prices`, `customers.budget`, `inventory.spoil`, `finance.rent` y `finance.power`. Sirven igual en mejoras, estilos, tiempo, campañas, sucesos y dificultades.
- `rect` de una ampliación es columna, fila, ancho y alto en celdas. Debe tocar el local.
- Un objetivo cuenta un evento (`event`) o mira un valor (`query`, como `Economy.Cash`). `match` filtra el evento y `field` suma un campo en lugar de contar uno.

- Préstamos y encargos están en `campaigns.json`. Un encargo cuenta eventos igual que un objetivo.
- Un suceso necesita los textos `<id>`, `<id>.text` y `<id>.<opción>`, y al menos una opción que no cueste dinero. Los papeles, dificultades e investigaciones necesitan también `<id>.text`.
- `seasons`, en `weather.json`, dice cuántos días dura cada estación y qué tiempo hace.

## Inicio de la partida

- `roles`: con un papel con `owner`, el jugador tiene personaje; sin él, solo dirige. Si dejas un solo papel, no se pregunta.
- `create` en `profile.json`: número de partidas (`slots`) y el id de la cinemática de introducción (`story`). Sin `story` se va directo a crear el negocio.
- `help`: los temas de la Ayuda, en orden. Cada uno necesita los textos `help.<tema>` y `help.<tema>.text`.
- `doorSound`: sonido al abrirse la puerta. `Regulars` en `modules`: `names` son los nombres de los clientes fieles, y `happy`, `chance`, `max`, `visit` y `tip`, cuándo aparecen y qué aportan.
- `Company` en `profile.json`: logos y colores que se pueden elegir. `looks` en `roles.json`: aspectos del dueño.

## Cinemáticas

```json
"cinematic.first_mojito": { "on": "Orders.Served", "match": { "recipe": "recipe.mojito" }, "steps": [
  { "camera": "owner", "zoom": 2, "title": "movie.mojito.title", "seconds": 2 },
  { "actor": { "id": "fan", "look": "customer.student", "from": "entry", "to": [3, 5] } },
  { "who": "customer.student", "art": "customer.student.idle", "text": "movie.mojito.1" }
] }
```

- `on` es `start` (partida nueva) o cualquier evento, y `match` filtra sus datos. Sale una vez por partida, salvo con `"repeat": true`.
- Sin `seconds`, un paso con texto espera a que el jugador pulse. Todos los campos de un paso están explicados al principio de `src/presentation/movie.js`.
- Los textos admiten `{company}`, `{owner}` y los datos del evento, como `{id}`.
- El jugador puede saltarlas o quitarlas en Opciones.

## El barrio

`scenery` en `profile.json` dice qué se dibuja alrededor del local: `houses` (dibujos de 96x96), `plants` (dibujo de 32x56 y su peso), `lamp` (32x64) `density` (de 0 a 1) y `glow` (puntos de cada dibujo que alumbran de noche: `[x, y, radio]`). Sin `scenery` solo hay césped.

## Efectos visuales

`eventVfx` en `profile.json` une un evento con uno o varios efectos. Todos los campos están explicados al principio de `src/presentation/vfx.js`: ráfagas, lluvia continua, colores, texto que sube, temblor y destello. El jugador baja su intensidad en Opciones.

## Textos e idiomas

- Nombre: añade el ID a `es.json` y `en.json`, por ejemplo `"item.vodka": "Vodka"`.
- Idioma nuevo: copia los `es.json` de `content/framework/` y `content/bar/`, tradúcelos, ejecuta `sync` y enlázalos en `languages` de `profile.json`. El texto `language.name` es el nombre que se ve en Opciones.
- Ningún texto visible va escrito en el código. La excepción es la pantalla de error de datos, que aparece antes de cargar los idiomas.

## Dibujos

1. Guarda el PNG en `assets/sprites/` con el ID como nombre: `item.vodka.png`.
2. Los clientes y empleados necesitan `customer.artist.idle.png` y los pasos `customer.artist.walk_1.png` y `customer.artist.walk_2.png`.
3. Ejecuta `sync`. Crea la animación en el objeto `TF_Art`. También puedes añadirla a mano en GDevelop.
4. Mejoras, ampliaciones, objetivos, papeles, campañas, sucesos e investigaciones no llevan dibujo. Los aspectos del dueño (`look.<nombre>`) lo llevan como un empleado.

Tamaños originales: 32x32 por celda. El juego los muestra al doble. Para sustituir un placeholder, cambia la imagen de su animación o dibuja encima del PNG de `assets/sprites/`. No uses `tools\run.cmd placeholders --force` después, porque pisa los dibujos.

## Sonidos

1. Guarda el archivo en `assets/sounds/` y ejecuta `sync`.
2. Defínelo en `sounds.json`: `"game.bell": { "resource": "assets/sounds/bell.wav", "volume": 60 }`.
3. Para que suene con un evento, añádelo a `eventSounds` en `profile.json`. Para que salga un aviso en pantalla, añádelo a `eventToasts` y escribe su texto `toast.<Evento>`.

## Reglas del juego

`profile.json` tiene los valores: dinero inicial, tamaño del local, puerta, horario, coste diario, muebles iniciales, frecuencia de clientes, plantilla máxima, tiempo de entrega, experiencia por nivel y por evento. Con `"enabled": false` se desactiva un módulo que nadie necesite, como `Cleaning` o `Employees`; su panel desaparece solo.

- `Market`: `supply` es cuánto hay de cada producto y `elasticity` cuánto cambia el precio al faltar. `Demand`: `hours` (minuto y cambio) y `week` (de lunes a domingo). `Finance`: `rent`, `perCell`, `powerPrice`, `tax` y `taxDays`. `Lighting`: `day` (minuto, luz de 0 a 1 y color del cielo).

## Interfaz

- Colores: `TF.theme`, al principio de `src/presentation/ui.js`.
- Pestaña nueva: un archivo en `src/presentation/panels/` con `TF.panel('id', { icon, needs, draw(ctx, x, y) {} })`, su texto `ui.tab.<id>` y `sync`. `recipes.js` es un ejemplo corto.
- Pantalla nueva: un archivo con `TF.screen('nombre', { enter(ctx) {}, draw(ctx) {} })`, registrado como un [módulo](crear-un-modulo.md), y una escena con la acción `TycoonFramework::Run`. Añade la escena a `scenes` del perfil.

## Otro juego

Crea `content/<juego>/` con su `profile.json`, añade los JSON como recursos y cambia el perfil en la acción `Run` de cada escena.

## Relacionado
[Bar Simulator](../05-perfiles/bar-simulator.md) · [Crear un módulo](crear-un-modulo.md)
