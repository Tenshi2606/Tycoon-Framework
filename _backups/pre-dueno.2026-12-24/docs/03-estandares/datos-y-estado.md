# Estándares de datos, configuración y estado

| Campo | Valor |
|---|---|
| Estado | Proposed (carga de definiciones: D-01 abierta; almacenamiento del estado: D-04 abierta) |
| Propósito | Separar los tipos de datos, fijar convenciones de IDs y nombres, y definir validaciones. |
| Alcance | Todos los datos del framework, perfiles y contenido. El formato del guardado está en [persistencia](../04-sistemas/persistencia.md). |

## 1. Cinco tipos de datos

| Tipo | Qué es | Mutable en partida | Dónde vive | Se guarda | Quién lo escribe |
|---|---|---|---|---|---|
| **Definitions** | Descripción estática de cosas (ítem, receta, mueble, arquetipo NPC) | No | Archivos de contenido → estructura de solo lectura (Data) | No | Contenido del juego |
| **Configuration** | Parámetros de módulos y reglas del juego (saldo inicial, tamaño de celda) | No (salvo opciones del jugador) | Perfil de juego | No (las opciones del jugador, aparte) | Perfil |
| **Runtime State** | Estado de la partida (saldo actual, muebles colocados, pedidos) | Sí | Estado privado de cada módulo | Parcialmente | Solo el módulo dueño |
| **Save Data** | Proyección serializable del Runtime State + metadatos de versión | — | Storage | Sí | Save, pidiendo a cada módulo su snapshot |
| **Presentation** | Referencias audiovisuales (sprite lógico, animación, sonido, icono, clave de texto) | No | Secciones `presentation` de las definiciones + Asset Registry | No | Contenido del juego |

Reglas:
1. **Nada derivable se guarda.** Si se puede recalcular desde definiciones + estado, no entra en el Save Data.
2. **Las definiciones nunca se copian al estado**; el estado guarda `defId` y se consulta Data. GDevelop no ofrece variables de solo lectura: la inmutabilidad es **convención** (solo Data escribe las definiciones, al arrancar).
3. **La presentación nunca es la verdad**: si se borra una instancia, el estado no cambia.
4. **Opciones del jugador** (volumen, idioma) son un almacenamiento aparte de las partidas (ver persistencia).

## 2. Convenciones de nombres

| Elemento | Convención | Ejemplo |
|---|---|---|
| Idioma de identificadores | Inglés ([ADR-0012](../07-adr/ADR-0012-idioma-identificadores-y-documentacion.md), Approved) | `Economy`, `BalanceChanged` |
| Idioma de documentación | Español (ADR-0012) | — |
| Módulo / servicio | PascalCase | `Economy`, `Facilities` |
| Extensión GDevelop | `TF_` + PascalCase | `TF_Economy`, `TF_Core` |
| Evento externo del framework | `TF_` + PascalCase | `TF_Loop`, `TF_Wiring` |
| Variable global del framework (si se usa) | `TF_` + PascalCase | `TF_Defs`, `TF_SaveBuffer` |
| Objetos de escena del framework | `TF_` + PascalCase | `TF_EntitySprite` |
| Objetos del juego concreto | PascalCase sin prefijo | `BarCounter` |
| Command / Query | `Modulo.Verbo` | `Economy.Debit` |
| Event | `Modulo.Participio` | `Building.Placed` |
| Result | `OK` / `ERR_MAYUSCULAS` | `ERR_CELL_OCCUPIED` |
| Definition ID | `tipo.nombre_snake` (minúsculas, `a-z0-9_`, un punto) | `item.coffee_beans`, `placeable.table_2x1` |
| Clave de configuración | camelCase | `startingBalance` |
| EntityId | entero > 0 emitido por Core.Entities | `42` |
| Asset ID | `categoria.nombre_snake` | `sprite.table_2x1`, `sfx.cash_register` |
| Clave de texto | `ambito.seccion.nombre` | `ui.hud.money` |

El prefijo `TF_` evita colisiones: en GDevelop una variable de escena con el mismo nombre que una global tiene prioridad [DOC].

## 3. Estructura de una definición [PROPUESTA]

Ejemplo **ilustrativo** (formato del framework, no un formato del motor):

```json
{
  "id": "placeable.table_2x1",
  "kind": "placeable",
  "tags": ["seating"],
  "footprint": { "w": 2, "h": 1 },
  "rotations": [0, 90, 180, 270],
  "cost": { "currency": "currency.cash", "amount": 120 },
  "facility": { "services": ["service.seat"], "slots": 2 },
  "presentation": { "sprite": "sprite.table_2x1", "icon": "icon.table_2x1", "nameKey": "content.placeable.table_2x1" }
}
```

Reglas:
- `id` y `kind` obligatorios; `kind` coincide con el prefijo del id.
- Secciones opcionales por módulo (`facility`, `production`, `sale`…). Un módulo inactivo ignora su sección; un módulo activo valida la suya.
- Referencias a otras definiciones **siempre por id completo**.
- Sin lógica: nada de expresiones ni scripts dentro de los datos. Las reglas variables se expresan con parámetros o con tablas.

## 4. Validación de datos

Boot valida, en este orden, y detiene el arranque si hay errores:
1. Unicidad de ids.
2. Formato de id (`tipo.nombre_snake`) y coincidencia `kind`/prefijo.
3. Referencias rotas (id inexistente).
4. Secciones de módulos activos válidas (campos obligatorios, rangos).
5. Assets referenciados existen en el registro (ver [assets](../04-sistemas/assets.md)).

Además, se recomienda (Fase 2+) un **validador fuera del motor** (script en `tools/`) que se ejecute antes de cada commit sobre los archivos de datos. Es más barato que validar con eventos y detecta errores antes de abrir GDevelop.

## 5. Carga de definiciones (decisión pendiente D-01)

| Opción | Cómo | A favor | En contra | Estado |
|---|---|---|---|---|
| A. Recurso JSON + extensión comunitaria "JSON resource loader" | Importar el `.json` como recurso y cargarlo en una variable | Archivos JSON editables fuera del motor, se exportan con el juego | Extensión comunitaria con revisión ligera [DOC] | HIPÓTESIS → POC-02 |
| B. Recurso JSON + función JS propia | Leer el recurso con la API del runtime y `JSONToVariableStructure2`/`JSON.parse` | Sin dependencia comunitaria | API de recursos de `gdjs` no verificada | HIPÓTESIS → POC-02 |
| C. Variables globales estructuradas editadas en GDevelop | Definiciones declaradas en el editor de variables | 100 % nativo | Edición tediosa, diffs ruidosos, difícil de validar fuera | DOC (variables estructuradas) |
| D. JSON como texto en una variable + `JSONToVariableStructure2` | Pegar el JSON en una variable de texto y convertir al arrancar | Nativo, el contenido sigue siendo JSON | Hay que sincronizar el texto con el archivo fuente | DOC (acción de conversión) |

**Hallazgo (Fase 3):** en el código de 5.6.289 no existe una acción de eventos nativa que cargue un recurso JSON en una variable; solo el runtime en JavaScript y algunas extensiones lo hacen. El perfil de juego ya usa la opción C ([ADR-0015](../07-adr/ADR-0015-perfil-como-variable-global.md)).

**Estado:** D-01 abierta. Se mantienen las cuatro alternativas sin preferencia hasta POC-02, que las evaluará en vista previa, exportación PC y (opcional) Android. Criterios: funciona en exportación, el contenido se puede editar y validar fuera del motor, diffs legibles en Git, sin dependencias frágiles.

Independientemente de la opción elegida, los archivos JSON en `data/` son la **fuente de verdad** en Git.

## 6. Estado en tiempo de ejecución

Se distinguen dos cuestiones:

| Cuestión | Estado | Regla |
|---|---|---|
| **Propiedad lógica** del estado | Proposed (ADR-0003/ADR-0005) | Cada módulo es dueño de su estado; solo él lo modifica y los demás lo usan mediante su contrato. No depende de dónde se almacene |
| **Almacenamiento físico** | D-04 abierta (POC-01) | Candidatos: variables de extensión (encapsulación impuesta por el motor) o variables globales `TF_State_<Modulo>` (visibles en el depurador, encapsulación por convención) |

- Cada módulo guarda su estado en un **único contenedor raíz** (estructura), esté donde esté almacenado.
- Hallazgos de la Fase 2 que condicionan D-04 ([investigación § 1b](../01-investigacion/gdevelop-capacidades.md#1b-extensiones-hallazgos-verificados-en-la-fase-2)): las variables **de escena** de extensión se reinician en cada carga de escena (E-2), por lo que no sirven para estado de partida; las **globales** de extensión duran toda la partida (E-1). Las funciones no leen variables globales del proyecto sin que se les pasen (E-3), por lo que la alternativa de globales prefijadas obliga a pasarlas como parámetros. POC-01 lo comprueba.
- Colecciones indexadas por id: estructura con claves de texto (`"42": {...}`) para acceso directo, o array si el orden importa. Documentar cuál en cada módulo.
- Ningún módulo lee ni escribe el contenedor de otro. Si necesita algo, añade una query al contrato del dueño.

## 7. Ciclo de vida de las definiciones (R-13)

Las partidas guardadas referencian definiciones por id. Cambiar o eliminar definiciones puede invalidarlas ([R-13](../06-proceso/pendientes-y-riesgos.md#2-riesgos-técnicos)). Reglas [PROPUESTA]:

1. **IDs estables:** un id publicado no se reutiliza para otra cosa ni se renombra sin entrada en `idRenames` del perfil.
2. **Contenido eliminado:** una definición no se borra en una versión publicada; se marca `"deprecated": true` (no aparece en catálogos ni se crea de nuevo, pero sigue resolviéndose para partidas existentes). Solo se elimina del todo con una migración que la sustituya (`idRenames`) o que retire sus referencias.
3. **Política por módulo:** cada ficha de módulo documenta qué hace al cargar una referencia a una definición inexistente (p. ej. retirar el colocable y reembolsar, descartar el ítem). Nunca se ignora en silencio: se registra en el log.
4. **Validación al cargar:** ver [persistencia § 6](../04-sistemas/persistencia.md#6-flujo-de-carga-y-recuperación).
5. **Validador externo:** comprueba que ningún id publicado desaparece entre versiones de `data/` sin `deprecated` o `idRenames`.

## Relacionado

- [Persistencia](../04-sistemas/persistencia.md) · [Perfiles](../05-perfiles/perfiles-de-juego.md) · [Assets](../04-sistemas/assets.md) · [ADR-0005](../07-adr/ADR-0005-datos-separados-por-tipo.md)
