# Investigación: capacidades de GDevelop relevantes para el framework

| Campo | Valor |
|---|---|
| Estado | Draft (investigación documental; ninguna capacidad probada todavía) |
| Propósito | Registrar qué ofrece realmente GDevelop y qué hay que probar antes de apoyar la arquitectura en ello. |
| Alcance | Funciones del motor usadas por el framework. No es un manual de GDevelop. |
| Versión del proyecto | `gdVersion` 5.6.289 (leído de `Tycoon Framework.json`) |
| Fecha de consulta | 2026-12-11 (wiki oficial en su versión actual) |

## Cómo leer este documento

Cada afirmación lleva una etiqueta:

| Etiqueta | Significado |
|---|---|
| **[DOC]** | Capacidad documentada en la wiki oficial (URL en § Fuentes). |
| **[PROBADO]** | Comprobado con una prueba en GDevelop. *A fecha de hoy no hay ninguna.* |
| **[PROPUESTA]** | Decisión arquitectónica nuestra apoyada en lo anterior. |
| **[HIPÓTESIS]** | Creemos que funciona, pero no está documentado o no se ha leído la fuente. Requiere POC. |

> **Fuentes de [DOC]:** wiki oficial y, desde la Fase 2, **código fuente oficial** (repositorio `4ian/GDevelop`, rama `master` y, para E-1, E-2, E-5 y E-13 a E-16, tag `v5.6.289`; leído el 2026-12-11) y **declaraciones del staff en el foro oficial** (citadas como tales). Lo leído en el tag `v5.6.289` es **lectura de código, no ejecución**; lo demás sigue sin verificarse contra 5.6.289 y se comprueba con POC-01 ([guía § 9](../poc/POC-01-guia-ejecucion.md#9-qué-verificar-específicamente-en-56289)) y D-08.

> La wiki describe la **última** versión de GDevelop. Algunas funciones pueden no existir en 5.6.289. Antes de usar una función reciente, comprobarla en el editor del proyecto.

---

## 1. Organización de lógica: escenas, eventos externos, funciones y extensiones

**Qué permite**
- Las escenas ejecutan su hoja de eventos de arriba abajo una vez por fotograma. [DOC]
- Un evento **Link** inserta los eventos de otra escena o de una hoja de **eventos externos** en la posición del Link. [DOC]
- Las **funciones** son acciones, condiciones o expresiones creadas con eventos. Se agrupan en **extensiones**. Tienen parámetros (objetos, comportamientos, número, texto, booleano, nombre de escena, capa, recurso, variable de escena, etc.) y las condiciones/expresiones devuelven valor. Los parámetros no se pueden modificar con acciones. [DOC]
- Las funciones pueden usar **variables de extensión** (globales y de escena) para estado intermedio. [DOC]
- Las extensiones pueden definir **funciones de ciclo de vida**: `onFirstSceneLoaded`, `onSceneLoaded`, `onScenePreEvents`, `onScenePostEvents`, `onScenePaused`, `onSceneResumed`, `onSceneUnloading`. Solo una de cada tipo por extensión. [DOC]
- La wiki muestra cómo **reemplazar eventos externos por funciones**: las funciones reciben parámetros y son reutilizables entre juegos; los eventos externos dependen de nombres concretos de objetos. [DOC]
- Las extensiones se pueden exportar y compartir. [DOC: existe la página "Share your extension"; proceso no leído]

**Limitaciones relevantes**
- Los eventos externos operan en el contexto de la escena que los incluye: los objetos y variables que usan deben existir allí. [HIPÓTESIS coherente con la doc]
- No hay llamada dinámica a una función por su nombre desde eventos. [HIPÓTESIS: no encontrado en la doc]
- Hallazgos de la Fase 2 sobre extensiones: ver § 1b.

**Solución recomendada** [PROPUESTA] — ver [ADR-0003](../07-adr/ADR-0003-modulo-como-extension.md)
Cada módulo del framework expone su contrato como funciones de una **extensión de eventos**; el reparto de módulos en extensiones (D-02) y dónde se almacena el estado (D-04) se deciden con POC-01. Las escenas solo contienen el "cableado" (eventos externos del Engine Layer) que llama a esas funciones en un orden explícito. No dependemos del orden de los ciclos de vida entre extensiones.

**Riesgos / a probar:** [POC-01](../poc/POC-01-modularidad.md).

### 1b. Extensiones: hallazgos verificados en la Fase 2

| # | Hallazgo | Etiqueta y fuente |
|---|---|---|
| E-1 | Las **variables globales de extensión** viven en el juego (`RuntimeGame`): se crean al cargar el juego, una colección por extensión que declare alguna, y duran toda la partida | [DOC] código (`runtimegame.ts`) |
| E-2 | Las **variables de escena de extensión** se crean al **cargar cada escena** y se descartan al destruirla: se reinician en cada carga de escena | [DOC] código (`runtimescene.ts`) |
| E-3 | Las funciones de extensión **no acceden directamente a variables globales ni de escena del proyecto**. El staff lo describe como decisión deliberada ("dependencias explícitas": usar parámetros); las acciones antiguas siguen listadas pero **obsoletas** | [DOC] foro, staff (4ian/davy) |
| E-4 | Las variables de extensión solo las usa la propia extensión; desde los eventos de escena se leen mediante expresiones/condiciones de la extensión | [DOC] foro, comunidad; coherente con E-3 |
| E-5 | Las **funciones de ciclo de vida** se registran como *callbacks* en arrays globales de `gdjs` al cargar el código de cada extensión; se ejecutan en **orden de registro**, para **todas** las extensiones del proyecto, y **no pueden tener parámetros**. No hay forma de "apagar" una extensión: solo un guard dentro de la función | [DOC] código (`EventsFunctionsExtensionCodeGenerator.cpp`, `gd.ts`) |
| E-6 | Qué determina el orden de registro entre extensiones (orden de la lista del proyecto, alfabético, otro) | [HIPÓTESIS] → POC-01 E2 |
| E-7 | Las funciones devuelven **un solo valor escalar**: booleano (condición), número o texto (expresión). Una función no puede devolver una estructura. Ver E-14 para parámetros de variable | [DOC] wiki de funciones (retornos); parámetros de variable por referencia: [HIPÓTESIS] → POC-01 E4 |
| E-8 | No existe un mecanismo formal de **dependencias entre extensiones** (la pestaña "Dependencies" es para dependencias npm/JS). Un reporte de la comunidad indica error al importar una extensión que requiere otra ausente | [DOC] foro (feature request y bug report, sin respuesta oficial) |
| E-9 | Una función de una extensión puede llamar a funciones de otra extensión (son acciones/condiciones como cualquier otra) | [HIPÓTESIS] → POC-01 E1 |
| E-10 | Las extensiones se exportan a un archivo `.json` y se importan en otro proyecto. Qué ocurre al reimportar una versión actualizada (qué se sobrescribe) | exportar: [DOC]; reimportar: [HIPÓTESIS] → POC-01 E9 |
| E-11 | Variables de extensión en el depurador | [HIPÓTESIS]: la comunidad indica que las de escena no se ven; alternativas: exponer valores por expresión y mostrarlos en un texto → POC-01 E7 |
| E-13 | Lo confirmado en el tag `v5.6.289` (lectura de código): E-1, E-2 y E-5 (callbacks por nombre exacto: `onFirstSceneLoaded`, `onSceneLoaded`, `onScenePreEvents`, `onScenePostEvents`, `onScenePaused`, `onSceneResumed`, `onSceneUnloading`) | [DOC] código v5.6.289 |
| E-14 | Los parámetros de tipo `Variable` ("Variable") y `Scene variable (deprecated)` existen **solo en acciones y condiciones**, no en expresiones; existe además `Resource` (relevante para POC-02) | [DOC] código v5.6.289 (`CompactValueTypeEditor.js`) |
| E-15 | Tipos de función: acción, condición, expresión, expresión y condición, acción con operador | [DOC] código v5.6.289 (`EventsFunction.h`) |
| E-16 | El editor de extensión muestra "Extension global variables" y "Extension scene variables"; la API JS de variables tiene `getAsNumber`, `setNumber`, `setString`, `getAsString`, `getChild`, `clearChildren` | [DOC] código v5.6.289 / `master` (`variable.ts` en `master`) |
| E-12 | La guía de buenas prácticas de extensiones recomienda: nombres PascalCase sin sufijo "Extension"; no usar miembros con prefijo `_` de otras extensiones; evitar JS salvo necesidad | [DOC] wiki |

Implicaciones recogidas en: [contratos § 8](../02-arquitectura/contratos.md#8-límites-de-las-funciones-de-gdevelop-fase-2), [datos § 6](../03-estandares/datos-y-estado.md#6-estado-en-tiempo-de-ejecución), [ADR-0003](../07-adr/ADR-0003-modulo-como-extension.md).

## 2. Variables

- Tipos: número, texto, booleano, estructura y array. [DOC]
- Alcances: global (vive mientras el juego corre, se borra al salir), escena, objeto (por instancia), y locales. [DOC]
- Si una variable de escena/objeto/parámetro tiene el mismo nombre que una global, tiene prioridad sobre la global. [DOC] → riesgo de colisión de nombres: usar prefijos.
- Nombres sin puntos, comas ni espacios. [DOC]
- Acceder a un hijo inexistente puede crearlo; existe la condición "Child existence" (`VariableChildExists2`). [DOC según doc de variables; comportamiento exacto en 5.6.289: HIPÓTESIS]
- Conversión JSON: acciones "Convert JSON to a variable" (`JSONToVariableStructure2`) y "Convert JSON to object variable" (`JSONToObjectVariableStructure`); expresiones `ToJSON(variable)` y `ObjectVarToJSON(object, variable)`. [DOC]

**Uso en el framework** [PROPUESTA]: estructuras por módulo con prefijo, serialización con `ToJSON` y carga con `JSONToVariableStructure2`. Ver [estándares de datos](../03-estandares/datos-y-estado.md).

## 3. Comportamientos y objetos personalizados

- Los comportamientos personalizados se crean con eventos dentro de una extensión y tienen métodos `onCreated`, `doStepPreEvents`, `doStepPostEvents`, `onDestroy`, `onActivate`, `onDeActivate`, además de propiedades. Un comportamiento puede requerir otro. [DOC]
- Los objetos personalizados (prefabs) existen; Save State indica que "no se serializan del todo". [DOC]

**Uso** [PROPUESTA]: comportamientos solo para lógica **de presentación por instancia** (p. ej. enlazar una instancia con su ID de entidad). La lógica de simulación no vive en `doStepPreEvents` de cada instancia, para poder pausarla y acelerarla de forma centralizada.

## 4. Escenas y ciclo de ejecución

- Acciones: "Change the scene" (`Scene`), "Pause and start a new scene" (`PushScene`), "Stop and go back to previous scene" (`PopScene`), precarga de escenas y objetos (`PrioritizeLoadingOfScene`, `LoadObjectAssets`). Condiciones `SceneJustBegins`, `SceneJustResumed`, `HasGameJustResumed`. [DOC]

**Uso** [PROPUESTA]: escenas mínimas (`Boot`, `MainMenu`, `Game`); el estado de la partida vive en variables que sobreviven al cambio de escena. Ver [core](../02-arquitectura/core.md).

## 5. Tiempo

- `TimeDelta()` = tiempo desde el último fotograma, respeta la escala de tiempo. Escala de tiempo de escena: acción `ChangeTimeScale`, expresión `TimeScale()`; escala `0` pausa todo lo basado en tiempo. Temporizadores de escena y de objeto respetan la escala. Acción `Wait`. [DOC]
- **Escala de tiempo por capa**: acción `ChangeLayerTimeScale`, expresión `LayerTimeScale(capa)`. [DOC]

**Limitaciones**: la escala de escena afecta también a la UI y a los tweens de UI. [DOC indirecto: tweens usan TimeDelta]

**Solución** [PROPUESTA] — ver [simulación y reloj](../04-sistemas/simulacion-y-reloj.md) y [ADR-0007](../07-adr/ADR-0007-reloj-centralizado.md): reloj propio con acumulador de ticks; la escala de tiempo de la **capa del mundo** acompaña visualmente la velocidad; la UI queda a escala 1. Que el movimiento de pathfinding respete la escala de la capa es [HIPÓTESIS → POC-04].

## 6. Persistencia

- **Storage**: guarda números y textos en el almacenamiento interno (LocalStorage en web; carpeta `leveldb` en escritorio). Organización Storage → Grupo (con `/`). Acciones de escribir, leer, borrar elemento y limpiar storage. [DOC]
- **Save State**: guarda y restaura el estado completo (objetos, variables, sonidos…) en el dispositivo o en una variable; perfiles de guardado; comportamiento "Save Configuration" para excluir objetos; acciones asíncronas con condiciones de éxito/fallo; recomendado guardar en puntos estables. Limitaciones: objetos personalizados no se serializan del todo, posibles límites de tamaño por dispositivo/navegador, guardados grandes pueden congelar brevemente. No documenta versionado ni migraciones. [DOC]
- **File system**: lectura/escritura de archivos solo en Windows, macOS y Linux. [DOC mencionado en la página de Storage]

**Solución** [PROPUESTA] — [ADR-0006](../07-adr/ADR-0006-persistencia-por-snapshots.md): guardado propio por snapshots JSON versionados de cada módulo, escritos como texto con Storage. Save State no se usa como mecanismo principal porque acopla el guardado a nombres de objetos/variables del motor y no ofrece migraciones. Tamaño máximo práctico de un texto en Storage: [HIPÓTESIS → POC-06].

## 7. Datos estáticos (definiciones)

- No hay en la wiki oficial una acción nativa documentada para "cargar un archivo JSON de recursos en una variable". [DOC: no encontrado]
- Existe la extensión **comunitaria** "JSON resource loader" (revisión ligera, experimental) con acciones para cargar un recurso JSON estático en una variable. [DOC, comunitaria]
- El motor tiene un tipo de recurso JSON interno (`gd::JsonResource` en la documentación de GDCore). [DOC técnica; uso desde eventos: HIPÓTESIS]
- La página de recursos indica que una ruta de recurso puede ser una URL que se descarga al arrancar. [DOC]

**Solución**: **pendiente** (D-01). Opciones evaluadas en [estándares de datos § Carga](../03-estandares/datos-y-estado.md#5-carga-de-definiciones-decisión-pendiente-d-01). Se resolverá con POC-02.

## 8. Recursos y assets

- Tipos documentados en el gestor de recursos: imágenes, audio, fuentes, vídeo. Todos los recursos de la lista se exportan con el juego. [DOC]
- Precarga/descarga de assets por objeto y por escena (acciones de escena). [DOC]
- Crear objetos por nombre en tiempo de ejecución desde un texto: [HIPÓTESIS → POC-07].

**Solución** [PROPUESTA]: [Asset Registry](../04-sistemas/assets.md) que traduce IDs lógicos a **objetos/animaciones/recursos ya importados** en el proyecto. Nunca a rutas de archivo arbitrarias.

## 9. Capas, cámara y coordenadas

- Cada capa tiene su cámara (mover, rotar, zoom). Opciones de centrado al redimensionar. Acciones para centrar la cámara y forzar límites. [DOC]
- `CursorX/CursorY` aceptan capa y cámara, devolviendo coordenadas relativas a esa cámara. [DOC]
- Expresiones genéricas de conversión de coordenadas entre capas: no encontradas en la referencia de cámara. [HIPÓTESIS: existen en versiones recientes; no verificado]

**Uso** [PROPUESTA]: capas `World` y `UI` (más las que haga falta). La conversión mundo↔celda es aritmética propia (ver [mundo](../04-sistemas/mundo-y-construccion.md)).

## 10. Colisiones, movimiento y navegación

- **Pathfinding por cuadrícula**: calcula rutas en una cuadrícula virtual (ancho/alto de celda y offset configurables); "Obstacle for pathfinding" con opción infranqueable o coste; usa la caja envolvente del obstáculo, no la máscara; diagonales opcionales; suavizado. "Move to a position" **no debe ejecutarse cada fotograma**; usar "Destination reached" o temporizadores. Los tilemaps con colisiones pueden ser obstáculos. [DOC]
- **Pathfinding por navmesh**: comportamientos de suelo/obstáculo y personaje; en 2D los objetos son siempre obstáculos; al mover/crear/borrar obstáculos el navmesh se **reconstruye** en el siguiente fotograma y puede saltar fotogramas; para movimiento en 4/8 direcciones la wiki recomienda el de cuadrícula. [DOC]
- Pathfinding y Physics son costosos; desactivar comportamientos innecesarios. [DOC]
- Coste de recalcular rutas al añadir obstáculos en el pathfinding por cuadrícula: no documentado. [HIPÓTESIS → POC-05]

**Solución** [PROPUESTA] — [ADR-0009](../07-adr/ADR-0009-navegacion-por-cuadricula.md): pathfinding por cuadrícula alineado con la cuadrícula de construcción; navmesh como alternativa si POC-05 lo justifica.

## 11. Tilemaps

- **Simple Tilemap**: solo tiles cuadrados, IDs por posición en el atlas, hitboxes por tile, edición en tiempo de ejecución mediante acciones. [DOC]
- **External Tilemap** (Tiled/LDtk). [DOC: existe la página; no leída]

**Uso** [PROPUESTA]: suelo y paredes con Simple Tilemap; el tilemap es **presentación**, la verdad de la ocupación vive en World (ver [mundo](../04-sistemas/mundo-y-construccion.md)).

## 12. JavaScript

- Eventos JavaScript con acceso a `runtimeScene`, `gdjs`, y dentro de funciones a `eventsFunctionContext`; código en modo estricto; la wiki recomienda ponerlo dentro de extensiones. [DOC]
- El runtime corre sobre tecnología web (navegador/Electron/WebView). [DOC parcial]

**Política** [PROPUESTA] — [ADR-0011](../07-adr/ADR-0011-politica-javascript.md): eventos nativos primero; JS solo dentro de funciones de extensión y con justificación escrita.

## 13. Entrada y móvil

- Por defecto los toques se reflejan como eventos de ratón; se puede desactivar. Multitáctil mediante identificadores de toque. Objetos táctiles: Button, Multitouch joystick, Slider, Toggle; extensiones Swipe y Pinch. [DOC]
- Los móviles son menos potentes; probar pronto en teléfono. [DOC]

**Uso** [PROPUESTA]: el módulo Input traduce ratón/teclado/táctil a **acciones lógicas** (`Select`, `Rotate`, `Cancel`, `PanCamera`…). Ver [core](../02-arquitectura/core.md).

## 14. Rendimiento

- Todos los eventos se ejecutan cada fotograma; reducir el número de instancias evaluadas con subeventos; profiler por secciones y grupos de eventos; culling automático; imágenes grandes llenan la memoria de GPU; pathfinding costoso. [DOC]

**Uso** [PROPUESTA]: simulación por ticks (no cada fotograma), frecuencias por sistema, cola de peticiones de ruta con presupuesto por fotograma. Mediciones en [validación](../06-proceso/validacion.md).

## 15. Git y estructura del proyecto

- El proyecto puede guardarse como **varios archivos en una carpeta** (escenas, diseños externos, eventos externos y extensiones en archivos separados) desde las propiedades del proyecto; reduce conflictos. [DOC]
- La wiki **advierte** de no tener la carpeta del proyecto sincronizada activamente por Dropbox, **OneDrive** o Google Drive: puede corromper el JSON del proyecto. [DOC]
- Estado actual: el proyecto está en un único archivo (`"folderProject": false`) y **dentro de OneDrive**. No hay repositorio Git. [PROBADO por inspección del archivo]

**Solución** [PROPUESTA] — [ADR-0010](../07-adr/ADR-0010-proyecto-multiarchivo-y-git.md).

---

## Fuentes consultadas (wiki oficial salvo indicación)

- Funciones: https://wiki.gdevelop.io/gdevelop5/events/functions/
- Buenas prácticas de extensiones: https://wiki.gdevelop.io/gdevelop5/extensions/best-practices/
- Código (rama master): `GDJS/Runtime/runtimegame.ts`, `GDJS/Runtime/runtimescene.ts`, `GDJS/Runtime/gd.ts`, `GDJS/GDJS/Events/CodeGeneration/EventsFunctionsExtensionCodeGenerator.cpp` en https://github.com/4ian/GDevelop
- Foro (staff y comunidad): [acceso a variables desde extensiones](https://forum.gdevelop.io/t/bring-back-a-way-for-easy-access-to-scene-variables-in-extensions/66200), [variables de extensión](https://forum.gdevelop.io/t/extensions-variables-global-and-scene-related-questions/67098), [depurador](https://forum.gdevelop.io/t/how-to-see-extension-scene-variables-in-debugger/77214), [extensiones requeridas](https://forum.gdevelop.io/t/required-extension-throws-an-error-if-they-are-missing/56215), [dependencias entre extensiones](https://forum.gdevelop.io/t/extension-as-dependencies/45886)
- Reemplazar eventos externos por funciones: https://wiki.gdevelop.io/gdevelop5/events/functions/replace-external-events/
- Link / eventos externos: https://wiki.gdevelop.io/gdevelop5/events/link
- Comportamientos personalizados: https://wiki.gdevelop.io/gdevelop5/behaviors/events-based-behaviors
- Variables (referencia): https://wiki.gdevelop.io/gdevelop5/all-features/variables/reference/
- Variables globales: https://wiki.gdevelop.io/gdevelop5/all-features/variables/global-variables/
- Conversiones (JSON): https://wiki.gdevelop.io/gdevelop5/all-features/common-conversions/reference/
- Escenas (referencia): https://wiki.gdevelop.io/gdevelop5/all-features/scene/reference
- Tiempo: https://wiki.gdevelop.io/gdevelop5/all-features/timers-and-time/ y https://wiki.gdevelop.io/gdevelop5/all-features/time/reference/
- Capas y cámaras: https://wiki.gdevelop.io/gdevelop5/interface/scene-editor/layers-and-cameras/ y https://wiki.gdevelop.io/gdevelop5/all-features/camera/reference
- Save State: https://wiki.gdevelop.io/gdevelop5/all-features/save-state
- Storage: https://wiki.gdevelop.io/gdevelop5/all-features/storage
- Recursos: https://wiki.gdevelop.io/gdevelop5/interface/project-manager/resources/
- JSON resource loader (comunitaria): https://wiki.gdevelop.io/gdevelop5/extensions/jsonresource-loader/
- Pathfinding por cuadrícula: https://wiki.gdevelop.io/gdevelop5/behaviors/pathfinding/
- Pathfinding navmesh: https://wiki.gdevelop.io/gdevelop5/behaviors/nav-mesh-pathfinding/
- Simple Tilemap: https://wiki.gdevelop.io/gdevelop5/objects/simple_tilemap/
- Ratón y táctil: https://wiki.gdevelop.io/gdevelop5/all-features/mouse-touch
- Trabajo en equipo / Git: https://wiki.gdevelop.io/gdevelop5/tutorials/how-to-use-gdevelop-as-a-team/
- JavaScript: https://wiki.gdevelop.io/gdevelop5/events/js-code/
- Rendimiento: https://wiki.gdevelop.io/gdevelop5/tutorials/how-to-debug-poor-performance

## Relacionado

- [Pruebas de viabilidad (POC)](../06-proceso/validacion.md#2-pruebas-de-viabilidad-poc)
- [Decisiones pendientes y riesgos](../06-proceso/pendientes-y-riesgos.md)
