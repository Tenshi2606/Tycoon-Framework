# Contratos de comunicación: Commands, Queries, Events y Results

| Campo | Valor |
|---|---|
| Estado | Proposed (mecanismo de cola pendiente de POC-03) |
| Propósito | Definir cómo se comunican Engine Layer, Core y módulos sin acoplarse. |
| Alcance | Semántica, nombres, cuándo usar cada tipo y su materialización en GDevelop. |

## 1. Resumen

| Tipo | Qué es | Sentido | Sincronía | Materialización en GDevelop [PROPUESTA] |
|---|---|---|---|---|
| **Command** | Petición de cambio de estado al módulo dueño | Llamante → dueño | Síncrono | **Acción** de la extensión del módulo |
| **Query** | Lectura sin efectos secundarios | Llamante → dueño | Síncrono | **Condición** (booleana) o **expresión** (número/texto) |
| **Result** | Resultado de un command | Dueño → llamante | Inmediato tras el command | Expresiones `LastResultCode()` / `LastResultValue()` del módulo |
| **Event** | Notificación de algo que **ya ocurrió** | Dueño → cualquiera | Asíncrono (siguiente tick) | Entrada en la cola del Bus |

Regla de oro: **los commands cambian, las queries leen, los eventos informan**. Nunca al revés.

## 2. Commands

- Solo el **módulo dueño** cambia su estado, y solo mediante sus commands.
- Un módulo puede invocar commands de módulos de los que **depende obligatoriamente**. Para integraciones opcionales, debe comprobar antes `Core.IsModuleActive("X")`.
- Nombre: `Modulo.Verbo[Complemento]` en inglés, imperativo: `Economy.Debit`, `Building.ConfirmPlacement`.
- Parámetros: tipos simples (número, texto, booleano). IDs como número (`EntityId`) o texto (`DefId`). Estructuras complejas, como JSON de texto solo si es imprescindible.
- Todo command deja un Result (§5), aunque el llamante pueda ignorarlo.
- Un command **no** espera a eventos ni encadena commands de vuelta hacia su llamante (evita ciclos).

## 3. Queries

- Sin efectos secundarios. Pueden llamarse cualquier número de veces por fotograma.
- Nombre: condiciones `Modulo.Is…/Has…/Can…` (convención oficial de GDevelop: las condiciones empiezan por "Is" [DOC]); expresiones con sustantivo: `Economy.Balance(currency)`.
- Una query puede consultar módulos de los que se depende; no publica eventos.

## 4. Events

- Describen hechos pasados: `Modulo.SustantivoParticipio` → `Economy.BalanceChanged`, `Building.Placed`, `Orders.StatusChanged`.
- Estructura de un evento [PROPUESTA]:

  | Campo | Tipo | Ejemplo |
  |---|---|---|
  | `type` | texto | `Building.Placed` |
  | `source` | texto | `Building` |
  | `tick` | número | 1532 |
  | `entityId` | número (0 si no aplica) | 42 |
  | `defId` | texto ("" si no aplica) | `placeable.counter_basic` |
  | `value` | número | coste, cantidad… |
  | `data` | estructura opcional | campos adicionales del tipo |

- **Entrega:** doble buffer. Durante el tick *T* los módulos publican en `Current`; al terminar el tick el Bus mueve `Current → Previous`. En el tick *T+1* los consumidores leen `Previous`. Ventajas: orden determinista, ningún módulo ve eventos a medio publicar, sin recursión.
- **Consumo:** cada módulo, en su `Tick`, recorre `Previous` filtrando por los tipos que le interesan (consulta `Core.EventCount(type)` / iteración con "For each child variable" [DOC]). No hay registro dinámico de suscriptores.
- **Eventos de presentación** (UI/sonido) leen también `Previous`; la latencia de un tick es invisible a ritmo normal y aceptable acelerado.
- Los eventos **no** se guardan. Al cargar una partida las colas empiezan vacías.
- Límite por tick configurable; si se supera se registra un aviso (indica un diseño que publica demasiado).

**Por qué no llamadas directas para todo:** obligarían a que Economy conozca Statistics, Progression, UI… Los eventos permiten integraciones opcionales sin dependencias.
**Por qué no solo eventos:** un command necesita respuesta inmediata (p. ej. "¿se pudo pagar?").

## 5. Results

- Cada módulo mantiene su último resultado: `LastResultCode()` (texto) y `LastResultValue()` (número, p. ej. el id creado).
- Códigos: `OK` o `ERR_<MOTIVO>` en mayúsculas: `ERR_INSUFFICIENT_FUNDS`, `ERR_CELL_OCCUPIED`, `ERR_UNKNOWN_DEF`, `ERR_MODULE_INACTIVE`, `ERR_INVALID_ARGUMENT`. `TF_Core` usa además `ERR_INVALID_PHASE`, `ERR_DUPLICATE_MODULE`, `ERR_UNKNOWN_MODULE`, `ERR_MODULE_FAILED` y `ERR_NOT_INITIALIZED` ([guía § 8](../08-guias/uso-del-framework.md#8-referencia-de-tf_core)).
- El llamante lee el resultado **inmediatamente** después del command, en el mismo evento. No se conserva historial.
- Errores de programación (IDs inexistentes, argumentos inválidos) además se registran en el log de diagnóstico del Bus.

## 6. Cómo evitar acoplamiento

1. Depender del **contrato** (funciones públicas), nunca de variables internas.
2. Integraciones opcionales → eventos o comprobación `IsModuleActive`.
3. Datos compartidos → por ID (`EntityId`, `DefId`), no copiando estado de otro módulo.
4. La UI solo usa queries y commands.
5. Cambiar un contrato público exige subir `contractVersion` y un ADR si afecta a más de un módulo.

## 7. Ejemplo de flujo (genérico)

```
Jugador confirma colocar "placeable.table_small" en la celda (5,3)
 Engine/UI  → Building.ConfirmPlacement(5,3)
 Building   → World.CanOccupy(...)               (query, Core)
            → Economy.Debit("cash", 120, "build") (command, integración opcional)
                ← LastResultCode = OK
            → Core.CreateEntity(...), World.Occupy(...)
            → publica Building.Placed (entityId=42)
 Tick T+1   Facilities lee Building.Placed → Register(42, ...)  (si está activo)
            Statistics lee Building.Placed → contador +1          (si está activo)
```

## 8. Límites de las funciones de GDevelop (Fase 2)

Consecuencias para los contratos de los hallazgos E-3, E-5 y E-7 de la [investigación § 1b](../01-investigacion/gdevelop-capacidades.md#1b-extensiones-hallazgos-verificados-en-la-fase-2):

1. **Retornos escalares:** una query devuelve booleano, número o texto. Las colecciones se exponen con accesores por índice (`Count()`, `IdAt(i)`) o como texto JSON; **no** se diseñan queries que devuelvan estructuras. Coste de serializar: POC-01 E5 y POC-03.
2. **Parámetros explícitos:** una función no lee variables del proyecto; todo lo que necesita llega por parámetros o vive en su propia extensión.
3. **Guard por función:** como una extensión existe siempre en el proyecto, "módulo desactivado" se implementa con un guard al inicio de cada command (`ERR_MODULE_INACTIVE`) y en `Tick`; coste: un evento por función pública.
4. **Sin ciclo de vida de extensión para reglas:** los callbacks de ciclo de vida corren para todas las extensiones y en orden no documentado (E-5, E-6); si se usan, solo con guard y sin dependencia de orden (reafirma [ADR-0003](../07-adr/ADR-0003-modulo-como-extension.md)).

## Relacionado

- [ADR-0004](../07-adr/ADR-0004-comunicacion-commands-queries-events.md) · [Módulos](modulos.md) · [Estándares de datos](../03-estandares/datos-y-estado.md)
