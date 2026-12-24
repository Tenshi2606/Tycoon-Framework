# Crear un módulo

| Campo | Valor |
|---|---|
| Estado | Draft (el módulo de ejemplo se ha ejecutado en las pruebas sin motor) |
| Propósito | Añadir una regla nueva al framework sin tocar los demás módulos. |
| Alcance | `src/modules/`. Para productos, muebles o textos basta con [añadir contenido](anadir-contenido.md). |

## Pasos

1. Crea `src/modules/weather.js` con el ejemplo de abajo.
2. Con GDevelop cerrado, ejecuta `tools\run.cmd sync`: añade el archivo a la extensión `TycoonFramework` en el orden correcto.
3. Actívalo en `content/bar/profile.json`, dentro de `modules`: `"Weather": { "config": { "rainChance": 0.5 } }`.
4. Ejecuta `tools\run.cmd validate` y `tools\run.cmd test`.

## Ejemplo completo

```js
// Tiempo atmosférico: decide si llueve al abrir.
(function () {
  'use strict';
  gdjs.TF.module({
    id: 'Weather',
    requires: ['Clock'],        // sin ellos no arranca
    optional: ['Customers'],    // se usan solo si m.active('Customers')
    defaults: { rainChance: 0.3 }, // el perfil puede cambiarlos
    state: () => ({ raining: false }), // se guarda: solo datos JSON
    commands: {
      SetRain({ raining }, m) {
        m.state.raining = !!raining;
        m.emit('Changed', { raining: m.state.raining }); // evento Weather.Changed
        return m.ok();
      },
    },
    queries: { IsRaining: (args, m) => m.state.raining },
    on: {
      'Business.Opened'(data, m) { m.call('Weather.SetRain', { raining: m.random() < m.cfg.rainChance }); },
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
| `m.allowed(def)` / `m.addGate(fn)` | Saber si una definición está disponible / añadir un motivo de bloqueo |
| `m.random()` / `m.newId()` | Azar e IDs guardados con la partida |

También existen `start(m)`, al crear la partida, y `tick(m)`, en cada tick. En `on`, la clave `'*'` recibe todos los eventos.

## Otras ampliaciones

- **Valor mejorable:** `TF.stat('weather.luck', 'percent')` junto al módulo, su texto `stat.weather.luck` y `m.bonus('weather.luck')` donde se use. Desde ese momento sirve en `effects` de una mejora.
- **Tarea del personal:** `TF.task('id', { needs, find, valid, arrive, cancel })` y su texto `task.<id>`. El contrato está al principio de `src/modules/employees.js` y hay cuatro ejemplos en `tasks.js`.

## Reglas

- Nada de `Math.random`, `Date` ni temporizadores: la partida dejaría de repetirse igual al cargarla.
- Los eventos no necesitan declararse en `requires`; los commands y queries sí.
- Cada `ERR_X` nuevo necesita su texto `error.ERR_X` en todos los idiomas. El validador lo comprueba.
- Si el módulo define contenido propio, registra su esquema con `TF.contentType`. Hay un ejemplo en `src/modules/inventory.js`.
- Si cambias la forma del estado, sube `version` y añade `migrations: { 2: (viejo) => nuevo }`.
- Añade una prueba en `tools/test.js` si hay reglas que puedan romperse.

## Relacionado
[Arquitectura implementada](../02-arquitectura/implementacion-js.md) · [ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md)
