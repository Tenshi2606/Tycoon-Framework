# Crear un módulo

| Campo | Valor |
|---|---|
| Estado | Draft (el módulo de ejemplo se ha ejecutado en las pruebas sin motor) |
| Propósito | Añadir una regla nueva al framework sin tocar los demás módulos. |
| Alcance | `src/modules/`. Para productos, muebles o textos basta con [añadir contenido](anadir-contenido.md). |

## Pasos

1. Crea `src/modules/luck.js` con el ejemplo de abajo.
2. Con GDevelop cerrado, ejecuta `tools\run.cmd sync`: añade el archivo a la extensión `TycoonFramework` en el orden correcto.
3. Actívalo en `content/bar/profile.json`, dentro de `modules`: `"Luck": { "config": { "chance": 0.5 } }`.
4. Ejecuta `tools\run.cmd validate` y `tools\run.cmd test`.

## Ejemplo completo

```js
// Suerte: decide al abrir si hoy es un buen día.
(function () {
  'use strict';
  gdjs.TF.module({
    id: 'Luck',
    requires: ['Clock'],        // sin ellos no arranca
    optional: ['Customers'],    // se usan solo si m.active('Customers')
    defaults: { chance: 0.3 }, // el perfil puede cambiarlos
    state: () => ({ lucky: false }), // se guarda: solo datos JSON
    commands: {
      SetLucky({ lucky }, m) {
        m.state.lucky = !!lucky;
        m.emit('Changed', { lucky: m.state.lucky }); // evento Luck.Changed
        return m.ok();
      },
    },
    queries: { IsLucky: (args, m) => m.state.lucky },
    on: {
      'Business.Opened'(data, m) { m.call('Luck.SetLucky', { lucky: m.random() < m.cfg.chance }); },
    },
  });
})();
```

## Qué hay en `m`

| Campo | Para qué |
|---|---|
| `m.cfg` | Configuración del perfil sobre `defaults` |
| `m.state` | Estado propio; se guarda |
| `m.tmp` | Estado que no se guarda; se reconstruye en `restored(m)` |
| `m.data('items')` | Definiciones de un tipo de contenido (solo lectura) |
| `m.call` / `m.query` | Usar otro módulo declarado |
| `m.emit('Nombre', datos)` | Publicar un evento propio |
| `m.ok(valor)` / `m.fail('ERR_X')` | Resultado de un command |
| `m.active('Id')` | Saber si un módulo opcional está activo |
| `m.bonus('stat')` / `m.setBonus(efectos)` | Leer lo que suman las mejoras / publicar las tuyas |
| `m.blocked(def)` / `m.addGate(fn)` | Código del motivo por el que no está disponible, o `''` / añadir un motivo de bloqueo |
| `m.setup` | Lo que el jugador eligió al crear la partida |
| `m.random()` / `m.newId()` | Azar e IDs guardados con la partida |

También existen `start(m)`, al crear la partida, y `tick(m)`, en cada tick. En `on`, la clave `'*'` recibe todos los eventos.

## Otras ampliaciones

- **Valor mejorable:** `TF.stat('luck.tips', 'percent')` junto al módulo, su texto `stat.luck.tips` y `m.bonus('luck.tips')` donde se use. Desde ese momento sirve en `effects` de una mejora.
- **Tarea del personal:** `TF.task('id', { needs, find, valid, arrive, cancel })` y su texto `task.<id>`. El contrato está al principio de `src/modules/employees.js` y hay cinco ejemplos en `tasks.js`.

## Reglas

- Nada de `Math.random`, `Date` ni temporizadores: la partida dejaría de repetirse igual al cargarla.
- Los eventos no necesitan declararse en `requires`; los commands y queries sí.
- Cada `ERR_X` nuevo necesita su texto `error.ERR_X` en todos los idiomas. El validador lo comprueba.
- Si el módulo define contenido propio, registra su esquema con `TF.contentType`. Hay un ejemplo en `src/modules/inventory.js`.
- Si cambias la forma del estado, sube `version` y añade `migrations: { 2: (viejo) => nuevo }`.
- Añade una prueba en `tools/test.js` si hay reglas que puedan romperse.

## Relacionado
[Arquitectura implementada](../02-arquitectura/implementacion-js.md) · [ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md)
