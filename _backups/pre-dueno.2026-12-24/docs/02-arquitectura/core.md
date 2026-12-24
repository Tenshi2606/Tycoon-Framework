# Core Layer

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Propósito | Definir los servicios comunes a todos los juegos y sus responsabilidades. |
| Alcance | Responsabilidades, estado propio y contratos principales de cada servicio del Core. Los detalles de reloj, mundo, persistencia y assets están en `04-sistemas/`. |

## 1. Principio

El Core contiene **solo** lo que cualquier tycoon necesita aunque no tenga economía, clientes ni producción. Si un servicio solo tiene sentido con un tipo de negocio, es un módulo, no Core.

## 2. Servicios lógicos

| Servicio | Responsabilidad | Estado que posee | Documento de detalle |
|---|---|---|---|
| **Boot** | Arranque: cargar perfil y definiciones, validar módulos, calcular orden de inicialización, gestionar el flujo de alto nivel (`Booting`, `Menu`, `Loading`, `Playing`, `Saving`, `Error`) | Registro de módulos (id, estado, orden), estado de flujo | este documento |
| **Bus** | Colas de eventos de dominio por tick, último `Result` por módulo, registro de diagnóstico | Cola actual, cola anterior, contadores | [contratos](contratos.md) |
| **Clock** | Tiempo de simulación, pausa, velocidades, calendario, frecuencias de tick | Tiempo simulado, tick, velocidad, calendario | [simulación y reloj](../04-sistemas/simulacion-y-reloj.md) |
| **Data** | Acceso de solo lectura a definiciones y configuración; validación de referencias | Definiciones cargadas (inmutables) | [datos y estado](../03-estandares/datos-y-estado.md) |
| **Entities** | Emitir IDs de entidad únicos, registrar tipo y módulo dueño, ciclo de vida (crear/destruir) | Contador de IDs, tabla `EntityId → {kind, owner, defId}` | este documento |
| **World** | Cuadrícula, conversión mundo↔celda, ocupación de celdas, límites, zonas | Configuración de cuadrícula, mapa de ocupación | [mundo y construcción](../04-sistemas/mundo-y-construccion.md) |
| **Save** | Ensamblar/leer snapshots, versionado, migraciones, ranuras, recuperación | Metadatos de ranuras, estado de la operación | [persistencia](../04-sistemas/persistencia.md) |
| **Input** | Traducir dispositivos a acciones lógicas; selección/hover/interacción con entidades | Mapa de acciones, estado de selección | este documento |
| **Assets** | Resolver IDs lógicos de assets a objetos/animaciones/sonidos del proyecto | Registro de assets (inmutable) | [assets](../04-sistemas/assets.md) |
| **Presentation** | Utilidades de UI (notificaciones, paneles, formato de números/tiempo) y audio (reproducir por ID lógico, volúmenes por canal) | Preferencias de audio, cola de notificaciones | este documento |

### Servicios lógicos y unidades físicas (D-02, abierta)

Los servicios de la tabla son **unidades lógicas** (responsabilidad, estado y contrato). Cómo se reparten en **unidades físicas** de GDevelop (extensiones) no está decidido. POC-01 comparará al menos:

| Alternativa | Ejemplo | A observar |
|---|---|---|
| Una extensión por servicio | `TF_Clock`, `TF_World`, `TF_Save`… | Coste y comodidad de llamadas entre extensiones |
| Agrupaciones | p. ej. Boot+Bus+Entities+Data juntos (se usan siempre a la vez) | Tamaño y legibilidad de cada extensión |
| Una sola extensión de Core | `TF_Core` con todos los servicios | Encapsulación entre servicios, conflictos en Git |

El contrato público de cada servicio se diseña igual en cualquier caso; solo cambia el prefijo de la extensión que lo aloja.

## 3. Boot

> **Implementado (Fase 3, `TF_Core` v0.1.0):** registro, validación de dependencias y de orden, inicialización, estados y diagnóstico. Uso, API y pruebas: [guía de uso](../08-guias/uso-del-framework.md). Cambio respecto a la propuesta: un error **no** detiene todo el arranque; el módulo afectado queda `Failed` y los que dependen de él `Blocked`, así el resto se puede probar. El juego puede negarse a continuar con `TF_Core::HasErrors`. Los pasos 1, 2 y 4 (definiciones, manifiestos, ciclos, versiones de contrato, esquema de configuración) siguen pendientes: hoy la configuración viene de `TF_Profile` y las dependencias se declaran con `RequireModule` (los ciclos son imposibles porque cada dependencia debe registrarse antes).

**Secuencia de arranque [PROPUESTA]**
1. Cargar definiciones del Core y del perfil activo (mecanismo D-01).
2. Leer los manifiestos de módulos (ver [módulos § manifiesto](modulos.md#2-manifiesto-de-módulo)).
3. Construir el conjunto de módulos **activos** = `enabled` en el perfil.
4. Validar: cada dependencia obligatoria está activa; no hay ciclos; versión de contrato compatible; configuración válida contra su esquema.
5. Verificar el **orden de inicialización**: es el orden de registro (`Core.RegisterModule(id, requires)` se llama en `TF_Wiring` en orden físico); cada dependencia obligatoria debe estar registrada **antes** que quien la requiere.
6. Si algo falla: estado `Error`, mostrar lista de errores, **no** inicializar ningún módulo.
7. Inicializar módulos en orden (`Init`), luego emitir `Core.BootCompleted`.

**Por qué rechazar todo ante un error:** un arranque parcial produce estados inconsistentes difíciles de depurar.

**Orden:** Boot no calcula un orden topológico: lo verifica. El orden físico de `TF_Wiring`/`TF_Loop` es la única fuente de verdad (el perfil solo decide qué módulos están activos). Así no hace falta JavaScript ni hay dos listas que mantener sincronizadas.

**Flujo de alto nivel:** máquina de estados pequeña en Boot. Las transiciones son commands (`Core.RequestState`) y emiten `Core.StateChanged`.

## 4. Entities

- Un **EntityId** es un entero positivo único dentro de una partida, emitido por `Core.CreateEntity(kind, ownerModule, defId)`. Nunca se reutiliza; el contador se guarda.
- El registro dice **qué módulo es dueño** del estado de la entidad. Los demás módulos solo guardan el `EntityId` como referencia.
- La **instancia** de GDevelop (sprite) es presentación: lleva el comportamiento `TF_EntityLink` con el `EntityId` y puede destruirse y recrearse sin perder estado.
- `Core.DestroyEntity(id)` emite `Core.EntityDestroyed`; cada módulo que guarde referencias a ese id debe limpiarlas al procesar el evento.

## 5. Input e interacción

- **Acciones lógicas** (`Select`, `Cancel`, `Rotate`, `PanCamera`, `Zoom`, `TogglePause`, `SpeedUp`…) definidas en datos; el resto del código consulta acciones, no teclas.
- **Puntero unificado**: posición en mundo (`CursorX/Y` sobre la capa `World` [DOC]) y en celda (vía World).
- **Interacción**: determina la entidad bajo el puntero (por colisión con la instancia y su `TF_EntityLink`), gestiona hover/selección y emite `Input.EntitySelected`. No decide qué significa seleccionar: eso lo hace el módulo o la UI que escucha.
- Móvil: compatibilidad mediante la duplicación toque→ratón por defecto [DOC]; gestos (pinch/pan) se añaden cuando se aborde móvil.

## 6. Presentation (UI y audio)

- La UI **lee** estado mediante queries y **escribe** solo mediante commands. Nunca modifica variables de un módulo.
- Audio por ID lógico (`sfx.ui_click`), resuelto por Assets; canales `Music`, `Sfx`, `Ui` con volumen configurable.
- Textos visibles por clave (`ui.hud.money`) para permitir localización futura. **No** se construye un sistema de localización ahora; solo se reserva la convención.

## 7. Qué NO es Core

Economía, inventario, construcción de muebles, NPC, pedidos, producción, empleados, progresión. Ver [módulos](modulos.md).

## Relacionado

- [Arquitectura general](arquitectura-general.md) · [Contratos](contratos.md) · [Estándares de datos](../03-estandares/datos-y-estado.md)
