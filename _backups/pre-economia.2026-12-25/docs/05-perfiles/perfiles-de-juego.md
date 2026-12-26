# Perfiles de juego y contenido

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Propósito | Definir cómo un juego concreto selecciona módulos, configuración, reglas y contenido sin tocar el Core. |
| Alcance | Formato del perfil, organización del contenido y relación con el proyecto GDevelop. |

## 1. Qué es un perfil

Un perfil es **solo datos**. Responde a: qué módulos están activos, con qué configuración, qué features opcionales, qué reglas y qué paquetes de contenido se cargan.

```json
{
  "id": "sandbox",
  "version": 1,
  "frameworkVersion": "0.1.0",
  "displayNameKey": "profile.sandbox.name",
  "modules": [
    { "id": "Economy",    "enabled": true,  "config": { "startingBalance": 1000, "allowNegative": false } },
    { "id": "Inventory",  "enabled": true,  "config": {} },
    { "id": "Building",   "enabled": true,  "config": { "refundRatio": 0.5, "pauseWhileBuilding": false } },
    { "id": "Facilities", "enabled": true,  "config": {} },
    { "id": "Agents",     "enabled": true,  "config": { "maxAgents": 40, "pathRequestsPerFrame": 4 } },
    { "id": "Customers",  "enabled": true,  "config": { "spawnPerHour": 6 } },
    { "id": "Orders",     "enabled": false, "config": {} }
  ],
  "features": { "research": false, "nightShift": false },
  "core": {
    "clock": { "tickSeconds": 0.25, "speeds": [0, 1, 2, 4], "maxTicksPerFrame": 8, "gameMinutesPerSimSecond": 1 },
    "world": { "cellSize": 32, "originX": 0, "originY": 0, "widthCells": 40, "heightCells": 30 }
  },
  "rules": { "openingHour": 9, "closingHour": 23 },
  "content": ["core", "sandbox"],
  "idRenames": {}
}
```

Ejemplo **ilustrativo** del formato del framework (no es un formato de GDevelop). Los valores de `core.clock` son ejemplos: D-07 sigue abierta. Claves exactas por módulo: en la ficha de cada módulo al implementarlo.

- El orden de inicialización **no** se declara en el perfil: lo fija el orden físico de `TF_Wiring` y Boot lo verifica ([core § Boot](../02-arquitectura/core.md#3-boot)). El orden de `modules` es indiferente.
- `features`: interruptores de capacidades opcionales **dentro** de un módulo (p. ej. Research dentro de Progression).
- `rules`: parámetros de reglas genéricas que algún módulo lee. Si una regla requiere lógica que no existe en ningún módulo, **no** se añade al Core: se crea un módulo del juego (ver §4).

## 2. Contenido

```
data/
  core/            definiciones mínimas del framework (monedas base, assets "missing")
  profiles/
    sandbox.json
    bar.json       (futuro)
  content/
    sandbox/       items.json, placeables.json, agents.json, recipes.json, ...
    bar/           (futuro)
```

- Un paquete de contenido = carpeta con archivos por `kind`.
- Los ids son globales dentro de un build; un juego carga solo `core` + su paquete.
- Esta estructura **no existe todavía**; se crea en la Fase 3 (Core mínimo). El mecanismo para meter estos JSON en el juego depende de D-01.

## 3. Relación con proyectos GDevelop (decisión pendiente D-03)

| Opción | Descripción | A favor | En contra |
|---|---|---|---|
| A. Plantilla | El framework es un proyecto plantilla; cada juego es una copia (rama o repositorio) | Simple; todo en un proyecto | Actualizar el framework en juegos ya copiados es manual |
| B. Extensiones exportadas | El framework se distribuye como archivos de extensión que cada juego importa | Actualizaciones más limpias | Proceso de exportar/importar no probado; las escenas y el cableado siguen siendo por juego |
| C. Monorepo con varios perfiles | Un solo proyecto GDevelop con varios perfiles y paquetes de contenido | Cero duplicación | Proyecto grande; assets de todos los juegos juntos |

**Estado (D-03, Proposed):** C (monorepo) durante el desarrollo inicial del framework. La forma de distribución a juegos (A, B u otra) se revisa antes de empezar el primer juego, tras probar la exportación de extensiones.

## 4. Reglas específicas de un juego

Si el Bar Simulator necesita una regla que no es genérica (p. ej. "happy hour"), opciones en orden de preferencia:
1. Expresarla con datos y módulos existentes (CalendarEvents + modificador de precio).
2. Un **módulo de juego** (`Bar_HappyHour`) que sigue el mismo contrato que los módulos compartidos y vive en el paquete del juego, no en el framework.
3. Solo si varios juegos lo necesitarían: proponer generalizarlo a módulo compartido mediante ADR.

## Relacionado

- [Módulos](../02-arquitectura/modulos.md) · [Estándares de datos](../03-estandares/datos-y-estado.md) · [Roadmap](../06-proceso/roadmap.md)
