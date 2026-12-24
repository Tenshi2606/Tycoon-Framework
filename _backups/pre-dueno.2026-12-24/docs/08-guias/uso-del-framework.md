# Guía de uso: arranque y gestión de módulos (Etapa A)

> **Versión anterior, en eventos.** El framework actual está en JavaScript: [arquitectura](../02-arquitectura/implementacion-js.md), [crear un módulo](crear-un-modulo.md) y [añadir contenido](anadir-contenido.md).

| Campo | Valor |
|---|---|
| Estado | Deprecated (implementado en `Tycoon Framework.json`; **no ejecutado todavía en el editor**) |
| Propósito | Explicar cómo arranca el framework, cómo se registra, configura, desactiva y consulta un módulo, y cómo añadir uno nuevo. |
| Alcance | `TF_Core` v0.1.0, los dos módulos de ejemplo, `TF_Wiring`, `TF_Profile` y la escena `TF_Demo`. |
| Decisiones | [ADR-0013](../07-adr/ADR-0013-una-extension-por-modulo.md) (empaquetado), [ADR-0014](../07-adr/ADR-0014-estado-en-variables-de-extension.md) (estado), [ADR-0015](../07-adr/ADR-0015-perfil-como-variable-global.md) (perfil) |

## 1. Qué hay en el proyecto

| Elemento | Tipo en GDevelop | Capa | Para qué sirve |
|---|---|---|---|
| `TF_Core` | Extensión (carpeta "Tycoon Framework") | Core | Arranque, registro de módulos, dependencias, estados, configuración y diagnóstico |
| `TF_ExampleCounter` | Extensión | Shared Module (ejemplo) | Módulo mínimo: estado propio, configuración, un command y queries |
| `TF_ExampleReporter` | Extensión | Shared Module (ejemplo) | Módulo con una dependencia obligatoria (`ExampleCounter`) |
| `TF_Wiring` | Eventos externos | Engine | Conecta los módulos del juego con `TF_Core`: registro, inicialización y tick |
| `TF_Profile` | Variable global (estructura) | Game Profile | Qué módulos están activos y sus parámetros |
| `TF_Demo` | Escena (escena inicial) | Ejemplo | Muestra el estado del framework y permite desactivar módulos y enviar commands |

La escena vacía original ("Escena sin título") se conserva sin cambios; se puede borrar cuando quieras.

## 2. Cómo probar la demo

1. **Cierra el proyecto en GDevelop si estaba abierto antes de esta entrega y no lo guardes** (si no, el editor sobrescribiría el archivo nuevo con la versión vieja que tiene en memoria). Después ábrelo de nuevo.
2. Pulsa **Vista previa**. Se abre `TF_Demo`.
3. Comprueba los resultados de la tabla. Anota cualquier diferencia literal (y, si hay, el error de la consola del depurador).

| # | Acción | Resultado esperado |
|---|---|---|
| T1 | Abrir la vista previa | Arriba: `phase: Running   errors: 0   warnings: 0`. Módulos: `ExampleCounter v1.0.0  Active` y `ExampleReporter v1.0.0  Active` |
| T2 | Mirar el log | En orden: `Boot started with profile FrameworkDemo.`, `Registered ExampleCounter v1.0.0.`, `Registered ExampleReporter v1.0.0.`, `Modules resolved: 2 registered.`, `Module ExampleCounter initialized.`, `Module ExampleReporter initialized.`, `Boot completed: 2 of 2 modules active, 0 errors, 0 warnings.` |
| T3 | Esperar 2 s | El valor de ExampleCounter sube 60 por segundo. Cada 120 ticks aparece `Report N: the ExampleCounter value is …` y "reports" aumenta |
| T4 | Pulsar **A** | El valor sube 10 de golpe; `last command: OK` |
| T5 | Pulsar **N** | `last command: ERR_INVALID_ARGUMENT`; el valor no baja |
| T6 | Pulsar **C** (desactivar ExampleCounter) | `ExampleCounter … Disabled (Disabled at runtime)`; `ExampleReporter … Blocked (Dependency ExampleCounter is Disabled)`; el valor y los reports se detienen; log: `Module ExampleCounter disabled.` y un WARN de bloqueo |
| T7 | Pulsar **A** con ExampleCounter desactivado | `last command: ERR_MODULE_INACTIVE` |
| T8 | Pulsar **C** otra vez | Los dos vuelven a `Active`; el valor **continúa** desde donde estaba (el estado no se pierde); log `Module ExampleReporter is active again.` |
| T9 | Pulsar **R** dos veces | Solo ExampleReporter pasa a `Disabled` y vuelve a `Active`; ExampleCounter no se ve afectado |

Pruebas de configuración incorrecta (haz una cada vez y deshazla con Ctrl+Z o restaurando la copia de `_backups/` si hace falta):

| # | Cambio | Resultado esperado |
|---|---|---|
| F1 | En `TF_Profile` → `Modules` → `ExampleCounter` → `Enabled` = false | Counter `Disabled (Disabled by the profile)`, Reporter `Blocked`; `Boot completed: 0 of 2 modules active, 0 errors, 1 warnings.` Pulsar C: WARN `… was not initialized at boot …` |
| F2 | En `TF_Wiring`, invertir el orden de las dos acciones Register | ERROR `Module ExampleReporter requires ExampleCounter, but ExampleCounter is registered after it…`; Reporter `Failed`, Counter `Active` |
| F3 | En `TF_Wiring`, invertir solo el orden de las dos acciones Init | ERROR `Module ExampleReporter was initialized while its dependency ExampleCounter is Ready…`; Reporter `Failed` |
| F4 | Borrar la acción `Register` de ExampleCounter | ERROR de dependencia ausente para Reporter y ERROR `Module ExampleCounter runs its Init but is not registered…` |
| F5 | Renombrar en `TF_Profile` el hijo `ExampleCounter` a `ExampleCountr` | WARN `The profile configures ExampleCountr, but no module with this id is registered…`; los dos módulos activos con valores por defecto |
| F6 | Borrar la acción `Init` de ExampleReporter | ERROR `Module ExampleReporter is registered but its Init action was never called…`; Reporter `Failed` |
| F7 | En `TF_Profile` → `ExampleCounter` → `Config` → `Step` = 5 | El valor sube 300 por segundo (sin tocar eventos) |

## 3. Cómo funciona

### 3.1 Arranque (una vez por partida)

`TF_Wiring` se enlaza en cada escena de juego. Su primer bloque solo se ejecuta mientras `TF_Core::IsBootRequired` es verdadero, es decir, la primera vez:

```
TF_Core::BeginBoot(TF_Profile)        copia el perfil, vacía el registro y el log
  Registro:  <Módulo>::Register ...   cada uno llama RegisterModule (+ RequireModule)
  TF_Core::ResolveModules             valida perfil, dependencias, orden y bloqueos
  Init:      <Módulo>::Init ...       mismo orden; cada uno usa BeginModuleInit / EndModuleInit
  TF_Core::CompleteBoot               falla quien quedó sin Init; fase Running
Cada frame (si TF_Core::IsRunning):  <Módulo>::Tick ...   mismo orden
```

El **orden físico de las acciones en `TF_Wiring` es el orden de inicialización y de tick**. `TF_Core` no reordena: verifica que cada dependencia esté antes y, si no, informa del error exacto y del arreglo. El estado de `TF_Core` vive en variables globales de extensión, así que sobrevive a los cambios de escena y el arranque no se repite.

### 3.2 Estados de un módulo

| Estado | Significado | ¿Funciona? |
|---|---|---|
| `Registered` | Registrado, pendiente de validar | No |
| `Ready` | Validado, pendiente de su `Init` | No |
| `Active` | Inicializado, habilitado y con todas sus dependencias activas | **Sí** |
| `Disabled` | Desactivado por el perfil o en ejecución (`DisableModule`) | No |
| `Blocked` | Habilitado, pero una dependencia no está activa | No |
| `Failed` | Error de configuración (dependencia ausente u ordenada mal, `Init` no llamado) | No, hasta corregir y reiniciar |

`TF_Core::ModuleReason("Id")` explica por qué un módulo no está activo.

### 3.3 Desactivar un módulo

Un módulo no se puede "quitar" del motor: sus funciones existen mientras la extensión esté en el proyecto. Desactivarlo significa que **su lógica no se ejecuta**: su `Tick` y sus commands empiezan con la condición `TF_Core::IsModuleActive("Id")`. En ejecución:

- `TF_Core::DisableModule("Id")`: pasa a `Disabled`, conserva su estado y bloquea a quienes dependen de él.
- `TF_Core::EnableModule("Id")`: vuelve a `Active` si fue inicializado en el arranque. Un módulo desactivado por el perfil no se puede activar en ejecución (`ERR_NOT_INITIALIZED`): actívalo en el perfil y reinicia.

## 4. Añadir un módulo nuevo

Ejemplo: un módulo `Weather` sin dependencias. Tiempo estimado: 10 minutos para el esqueleto.

1. **Crea la extensión** `TF_Weather` (los módulos de juegos concretos usan su propio prefijo, por ejemplo `Bar_Cocktails`). La forma más rápida: en el gestor de proyecto, duplica `TF_ExampleCounter` (clic derecho) y renómbrala; después cambia el id `"ExampleCounter"` por `"Weather"` en sus funciones.
2. **Variables de estado:** en las variables globales de la extensión. Solo las usa esta extensión ([ADR-0014](../07-adr/ADR-0014-estado-en-variables-de-extension.md)).
3. **Funciones obligatorias** (grupo "Lifecycle"):

| Función | Tipo | Eventos |
|---|---|---|
| `Register` | Acción | `TF_Core::RegisterModule("Weather", "1.0.0")`; una `TF_Core::RequireModule("Weather", "<Id>")` por dependencia obligatoria |
| `Init` | Acción | Un evento con la condición `TF_Core::BeginModuleInit("Weather")` y las acciones: inicializar el estado (leer parámetros con `TF_Core::ModuleConfigNumber("Weather", "Clave", defecto)`) y, al final, `TF_Core::EndModuleInit("Weather")` |
| `Tick` | Acción | Un evento con la condición `TF_Core::IsModuleActive("Weather")` y la lógica de un paso |

4. **Commands** (acciones): primero el guard `IsModuleActive` invertido → `LastResult = "ERR_MODULE_INACTIVE"`; después la validación de argumentos (`ERR_INVALID_ARGUMENT` u otros códigos `ERR_<MOTIVO>`); después la acción y `LastResult = "OK"`. Usa eventos mutuamente excluyentes (copia la función `Add` del ejemplo).
5. **Queries:** expresiones o condiciones que solo leen. Siempre una expresión `LastResultCode()`.
6. **`TF_Wiring`:** añade `TF_Weather::Register`, `TF_Weather::Init` y `TF_Weather::Tick` en los tres bloques, **en la misma posición relativa**, después de los módulos de los que depende.
7. **`TF_Profile`:** opcional. Añade `Modules` → `Weather` (estructura) con `Enabled` (booleano) y `Config` (estructura con sus parámetros). Si no existe, el módulo arranca habilitado con sus valores por defecto.
8. Ejecuta la vista previa y revisa el log: debe aparecer `Registered Weather…` y `Module Weather initialized.`

Para usar otro módulo desde el tuyo: llama solo a sus acciones, condiciones y expresiones públicas (`TF_Otro::Algo()`), declara la dependencia con `RequireModule` y no leas nunca sus variables.

## 5. Modificar un módulo existente

- **Parámetros:** cambia `TF_Profile`, no los eventos.
- **Lógica interna:** libre, mientras no cambien el nombre, los parámetros ni el significado de sus funciones públicas.
- **Contrato público** (nombres, parámetros, códigos de resultado): cámbialo solo con un ADR si otro módulo lo usa; sube la versión de `RegisterModule`. Busca usos con la búsqueda de eventos del editor antes de renombrar.
- **Renombrar el id del módulo:** cambia el texto en todas sus funciones y en `TF_Profile`; el log avisará de cualquier resto.

## 6. Configuración (`TF_Profile`)

```
TF_Profile (estructura)
├─ ProfileId: "FrameworkDemo"
├─ Config (estructura)          configuración global: TF_Core::ConfigNumber / ConfigText
│   └─ MaxLogEntries: 200
└─ Modules (estructura)
    ├─ ExampleCounter: { Enabled: true, Config: { StartValue: 0, Step: 1 } }
    └─ ExampleReporter: { Enabled: true, Config: { ReportEveryTicks: 120 } }
```

Las claves ausentes usan el valor por defecto que indica el módulo. Un juego distinto tendrá su propio `TF_Profile` con sus módulos.

## 7. Diagnóstico

- **Log:** `TF_Core::LogText(N)` (últimas N entradas). Cada entrada también va a la consola del depurador como info, warning o error (grupo `TycoonFramework`).
- **Contadores:** `TF_Core::ErrorCount()`, `TF_Core::WarningCount()`, condición `TF_Core::HasErrors`.
- **Módulos:** `TF_Core::ModulesSummary()`, `ModuleState`, `ModuleReason`, `ModuleVersion`.
- Los mensajes dicen qué pasó **y qué cambiar**. Los de la tabla F1–F6 son los casos previstos.
- Los módulos registran sus propios mensajes con `TF_Core::LogInfo/LogWarning/LogError(Fuente, Mensaje)`.

## 8. Referencia de `TF_Core`

| Grupo | Función | Tipo | Uso |
|---|---|---|---|
| Boot | `BeginBoot(Profile)`, `ResolveModules`, `CompleteBoot` | Acciones | Solo en `TF_Wiring` |
| Boot | `RegisterModule(Id, Version)`, `RequireModule(Id, DepId)` | Acciones | En el `Register` de cada módulo |
| Boot | `BeginModuleInit(Id)` / `EndModuleInit(Id)` | Condición / acción | En el `Init` de cada módulo |
| Boot | `IsBootRequired`, `IsRunning`; `BootPhase()` | Condiciones; texto | `TF_Wiring`, UI |
| Modules | `IsModuleActive(Id)`, `IsModuleEnabled(Id)`, `IsModuleRegistered(Id)` | Condiciones | Guard de cada Tick y command |
| Modules | `DisableModule(Id)`, `EnableModule(Id)` | Acciones | En ejecución |
| Modules | `ModuleState`, `ModuleReason`, `ModuleVersion`, `ModulesSummary`; `ModuleCount`, `ActiveModuleCount` | Texto; número | UI, depuración |
| Configuration | `ConfigNumber/ConfigText(Key, Default)`, `ModuleConfigNumber/ModuleConfigText(Id, Key, Default)` | Expresiones | Leer el perfil |
| Diagnostics | `LogInfo/LogWarning/LogError(Source, Message)`; `LogText(N)`, `ErrorCount`, `WarningCount`, `LastResultCode`; `HasErrors` | Acciones; expresiones; condición | Mensajes y consulta |

Códigos de resultado de `TF_Core`: `OK`, `ERR_INVALID_PHASE`, `ERR_INVALID_ARGUMENT`, `ERR_DUPLICATE_MODULE`, `ERR_UNKNOWN_MODULE`, `ERR_MODULE_FAILED`, `ERR_NOT_INITIALIZED`.

## 9. Reglas

- No leer ni escribir variables de otra extensión; usar sus funciones.
- Toda lógica de un módulo pasa por `Tick` o por sus commands, con guard `IsModuleActive`.
- No usar funciones de ciclo de vida de extensión (`onScenePreEvents`…) para reglas: no se pueden desactivar ni ordenar.
- No crear eventos por cada producto, mueble o receta: los módulos recorren definiciones (siguiente etapa).
- Un módulo con contenido de un juego concreto no lleva el prefijo `TF_`.

## 10. Limitaciones conocidas (v0.1.0)

- **No ejecutado:** el proyecto se generó y validó de forma estática contra el código fuente de 5.6.289; falta la primera ejecución en el editor (§ 2).
- El tick es por frame; el reloj de simulación (pausa, aceleración, frecuencia) es la siguiente etapa.
- Un módulo desactivado por el perfil no se puede activar sin reiniciar.
- Las versiones se registran pero no se comparan entre módulos.
- Sin guardado: el estado de los módulos vive mientras dure la partida.
- Las definiciones de contenido (productos, muebles…) aún no tienen mecanismo de carga: ver D-01 en [pendientes](../06-proceso/pendientes-y-riesgos.md).
