# Arquitectura general

| Campo | Valor |
|---|---|
| Estado | Proposed (pendiente de POC-01 a POC-04) |
| Propósito | Describir las capas, sus reglas de dependencia y cómo se materializan en GDevelop. |
| Alcance | Estructura global. El detalle de cada pieza está en los documentos enlazados. |

## 1. Capas

Partimos de las cinco capas propuestas y las evaluamos. Se mantienen, con dos ajustes: (a) el **Engine Layer** no es una capa de lógica, es el *cableado* con GDevelop; (b) el Core se reduce a lo que necesitan **todos** los juegos.

```
┌──────────────────────────────────────────────────────────┐
│ Game Content   datos del juego: productos, recetas,      │  ← solo datos + assets
│                muebles, NPC, progresión, textos          │
├──────────────────────────────────────────────────────────┤
│ Game Profile   qué módulos, qué configuración, qué reglas│  ← solo datos
├──────────────────────────────────────────────────────────┤
│ Shared Modules Economy, Inventory, Building, Facilities, │  ← extensiones GDevelop
│                Agents, Customers, Orders, Production…    │
├──────────────────────────────────────────────────────────┤
│ Core           Boot, Bus, Clock, Data, Entities, World,  │  ← extensiones GDevelop
│                Save, Input, Assets, Presentation         │
├──────────────────────────────────────────────────────────┤
│ Engine Layer   escenas, capas, objetos, eventos externos │  ← proyecto GDevelop
│                de cableado, comportamientos de enlace    │
└──────────────────────────────────────────────────────────┘
```

| Capa | Contiene | Puede depender de | No puede |
|---|---|---|---|
| Engine Layer | Escenas, capas, objetos, instancias, eventos externos de cableado (`TF_Loop`, `TF_Wiring`), comportamientos de enlace instancia↔entidad | Core y módulos (los llama) | Contener reglas de negocio |
| Core | Servicios genéricos (ver [core.md](core.md)) | Motor GDevelop | Conocer módulos concretos o temática |
| Shared Modules | Reglas genéricas de gestión (ver [modulos.md](modulos.md)) | Core + dependencias declaradas | Conocer un juego concreto; tocar el estado de otro módulo |
| Game Profile | Selección de módulos, configuración, reglas y features (ver [perfiles](../05-perfiles/perfiles-de-juego.md)) | Esquemas de Core/módulos | Contener lógica |
| Game Content | Definiciones (ver [datos](../03-estandares/datos-y-estado.md)) y assets | Esquemas de módulos | Contener lógica |

**Regla de dependencia:** solo hacia abajo. El Engine Layer es la excepción "hacia arriba": es quien invoca al Core y a los módulos, porque en GDevelop la ejecución nace en las escenas.

## 2. Materialización en GDevelop [PROPUESTA]

| Concepto | Pieza de GDevelop | Fundamento |
|---|---|---|
| Módulo / servicio del Core (unidad lógica) | Alojado en una **extensión de eventos** con funciones públicas; el reparto módulos↔extensiones está abierto (D-02) | Funciones con parámetros, retorno y variables de extensión [DOC]. [ADR-0003](../07-adr/ADR-0003-modulo-como-extension.md) |
| Contrato público | Acciones (commands), condiciones/expresiones (queries) de la extensión | [contratos.md](contratos.md) |
| Estado mutable de un módulo | Propiedad lógica: siempre del módulo. Almacenamiento físico: variables de extensión o global `TF_State_<Modulo>` | D-04 abierta / POC-01 |
| Bucle de simulación | Evento externo `TF_Loop` enlazado en la escena de juego | Orden explícito, no dependemos del orden de ciclos de vida entre extensiones |
| Cableado del perfil | Evento externo `TF_Wiring` (qué módulos se inicializan y actualizan) | Las funciones no se pueden invocar por nombre dinámico [HIPÓTESIS] |
| Definiciones | Estructura de solo lectura cargada al arrancar | Mecanismo pendiente D-01 / POC-02 |
| Presentación por instancia | Comportamiento `TF_EntityLink` (guarda el `EntityId`) | Comportamientos personalizados [DOC] |

Los nombres concretos (`TF_Loop`, `TF_Wiring`, prefijo `TF_`) se fijan en [estándares](../03-estandares/datos-y-estado.md#2-convenciones-de-nombres).

## 3. Flujo de un fotograma [PROPUESTA]

```
Escena Game, cada fotograma (orden de la hoja de eventos):
 1. Input.Poll                → traduce ratón/teclado/táctil a acciones lógicas
 2. Engine: UI y modo build   → emite Commands a los módulos
 3. Clock.Advance             → calcula cuántos ticks de simulación tocan (0..N)
 4. Repetir N veces:          
      Bus.BeginTick
      Para cada módulo, en el orden físico de TF_Loop (una llamada por módulo,
      protegida por Core.IsModuleActive y su frecuencia):
          Modulo.Tick
      Bus.EndTick             → los eventos publicados pasan a ser visibles
 5. Presentation.Sync         → posiciones/animaciones/HUD desde el estado
```

Puntos clave:
- La simulación avanza **por ticks** discretos; la presentación cada fotograma.
- El orden de actualización es el **orden físico de las llamadas en `TF_Loop`/`TF_Wiring`** (una sola fuente de verdad). No se puede iterar módulos por nombre ([HIPÓTESIS] no hay llamada dinámica a funciones), así que cada módulo tiene su llamada explícita. Boot **verifica** ese orden contra las dependencias declaradas (ver [core § Boot](core.md#3-boot)).
- Los eventos de dominio publicados en un tick se entregan al **siguiente** tick (determinismo, sin reentradas). Ver [contratos](contratos.md#4-events).

## 4. Ciclo de vida de un módulo

```
Declared → Validated → Initialized → Running ⇄ (Paused por el reloj) → Disposed
                 ↘ Rejected (dependencia ausente o ciclo) 
```

1. **Declared**: aparece en el perfil con `enabled: true`.
2. **Validated**: Boot comprueba manifiesto, dependencias obligatorias activas, ausencia de ciclos y validez de su configuración.
3. **Initialized**: `Init(config)` crea su estado vacío o lo restaura desde un guardado (`ImportState`).
4. **Running**: recibe `Tick` según su frecuencia y atiende commands/queries.
5. **Disposed**: al salir a menú o cargar otra partida, `Reset` limpia su estado.

Un módulo **desactivado** no pasa de "Declared": no se inicializa, no recibe ticks y sus commands devuelven `ERR_MODULE_INACTIVE` (ver [contratos](contratos.md#5-results)).

## 5. Escenas previstas [PROPUESTA, no implementar en Fase 01]

| Escena | Responsabilidad |
|---|---|
| `Boot` | Cargar definiciones y perfil, validar, preparar registro de módulos, ir al menú |
| `MainMenu` | Nueva partida, cargar, opciones |
| `Game` | Mundo, simulación, HUD (capas `World`, `WorldOverlay`, `UI`) |

Ventanas modales (pausa, tienda, construcción) como **capas** de `Game`, no como escenas, para no pausar la simulación por cambiar de escena. Si alguna requiere escena propia, se usa `PushScene`/`PopScene` [DOC].

El proyecto actual contiene solo una escena vacía (`Escena sin título`). No se modifica en esta fase.

## 6. Por qué no más capas ni más abstracción

- No hay un "servicio de inyección de dependencias" ni "interfaces" formales: GDevelop no tiene ese mecanismo y simularlo con eventos sería caro. Las dependencias se declaran en el manifiesto y se validan en Boot.
- No hay sistema de eventos con suscriptores dinámicos: cada módulo consulta la cola de eventos del tick anterior filtrando por tipo. Es simple, depurable y suficiente (ver [ADR-0004](../07-adr/ADR-0004-comunicacion-commands-queries-events.md)).
- No hay ECS genérico: las entidades son un ID + estado en el módulo dueño + (opcional) una instancia de presentación.

## Relacionado

- [Core](core.md) · [Módulos](modulos.md) · [Contratos](contratos.md)
- [ADR-0002 Capas](../07-adr/ADR-0002-arquitectura-en-capas.md)
- [Investigación GDevelop](../01-investigacion/gdevelop-capacidades.md)
