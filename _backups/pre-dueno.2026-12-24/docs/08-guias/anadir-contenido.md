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

- `price` es el coste por unidad en productos y el precio de venta en recetas. `pack` es cuántas unidades se compran juntas.
- `station` une recetas y muebles: una receta solo se pide si hay un mueble con esa estación.
- Campos opcionales de un mueble: `seats` (celdas donde se sientan, desde la esquina), `station`, `storage` (capacidad extra), `ambience` (mejora la satisfacción) y `rotates` (se puede girar; necesita otro dibujo llamado `<id>.side`).
- `category` crea la pestaña en Construir. Su nombre es el texto `category.<nombre>`.
- `level` funciona en productos, muebles, empleados, mejoras, ampliaciones y objetivos: no están disponibles hasta ese nivel.
- `weight` es la frecuencia con la que aparece un cliente. `patience` y `consume` son segundos a velocidad x1. `tip` es la propina: 0.1 es un 10 %.
- `tasks` de un empleado va por prioridad. Existen `prepare`, `serve`, `restock` y `clean`.
- `growth` multiplica el precio de una mejora en cada compra. `effects` admite `customers.rate`, `customers.patience`, `ambience`, `production.speed`, `inventory.capacity`, `suppliers.discount`, `suppliers.speed`, `employees.speed`, `employees.slots` y `sales.price`.
- `rect` de una ampliación es columna, fila, ancho y alto en celdas. Debe tocar el local.
- Un objetivo cuenta un evento (`event`) o mira un valor (`query`, como `Economy.Cash`). `match` filtra el evento y `field` suma un campo en lugar de contar uno.

## Textos e idiomas

- Nombre: añade el ID a `es.json` y `en.json`, por ejemplo `"item.vodka": "Vodka"`.
- Idioma nuevo: copia los `es.json` de `content/framework/` y `content/bar/`, tradúcelos, ejecuta `sync` y enlázalos en `languages` de `profile.json`. El texto `language.name` es el nombre que se ve en Opciones.
- Ningún texto visible va escrito en el código. La excepción es la pantalla de error de datos, que aparece antes de cargar los idiomas.

## Dibujos

1. Guarda el PNG en `assets/sprites/` con el ID como nombre: `item.vodka.png`.
2. Los clientes y empleados necesitan `customer.artist.idle.png` y los pasos `customer.artist.walk_1.png` y `customer.artist.walk_2.png`.
3. Ejecuta `sync`. Crea la animación en el objeto `TF_Art`. También puedes añadirla a mano en GDevelop.
4. Mejoras, ampliaciones y objetivos no llevan dibujo.

Tamaños originales: 32x32 por celda. El juego los muestra al doble. Para sustituir un placeholder, cambia la imagen de su animación o dibuja encima del PNG de `assets/sprites/`. No uses `tools\run.cmd placeholders --force` después, porque pisa los dibujos.

## Sonidos

1. Guarda el archivo en `assets/sounds/` y ejecuta `sync`.
2. Defínelo en `sounds.json`: `"game.bell": { "resource": "assets/sounds/bell.wav", "volume": 60 }`.
3. Para que suene con un evento, añádelo a `eventSounds` en `profile.json`. Para que salga un aviso en pantalla, añádelo a `eventToasts` y escribe su texto `toast.<Evento>`.

## Reglas del juego

`profile.json` tiene los valores: dinero inicial, tamaño del local, puerta, horario, coste diario, muebles iniciales, frecuencia de clientes, plantilla máxima, tiempo de entrega, experiencia por nivel y por evento. Con `"enabled": false` se desactiva un módulo que nadie necesite, como `Cleaning` o `Employees`; su panel desaparece solo.

## Interfaz

- Colores: `TF.theme`, al principio de `src/presentation/ui.js`.
- Pestaña nueva: un archivo en `src/presentation/panels/` con `TF.panel('id', { icon, needs, draw(ctx, x, y) {} })`, su texto `ui.tab.<id>` y `sync`. `recipes.js` es un ejemplo corto.
- Pantalla nueva: un archivo con `TF.screen('nombre', { enter(ctx) {}, draw(ctx) {} })`, registrado como un [módulo](crear-un-modulo.md), y una escena con la acción `TycoonFramework::Run`. Añade la escena a `scenes` del perfil.

## Otro juego

Crea `content/<juego>/` con su `profile.json`, añade los JSON como recursos y cambia el perfil en la acción `Run` de cada escena.

## Relacionado
[Bar Simulator](../05-perfiles/bar-simulator.md) · [Crear un módulo](crear-un-modulo.md)
