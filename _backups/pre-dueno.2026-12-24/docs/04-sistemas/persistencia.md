# Persistencia y versionado

| Campo | Valor |
|---|---|
| Estado | Proposed (POC-06 pendiente) |
| Propósito | Definir el formato del guardado, su versionado, migraciones, validación y recuperación. |
| Alcance | Servicio Save (Core) y obligaciones de cada módulo. |

## 1. Decisión de base [PROPUESTA — ADR-0006]

Guardado **propio por snapshots**: cada módulo exporta su estado como JSON; Save lo ensambla en un documento versionado y lo escribe como **texto** con Storage [DOC]. Al cargar, Save lo valida, migra y entrega a cada módulo su parte.

**Por qué no Save State como mecanismo principal:**
- Guarda objetos y variables **tal como existen en el motor** [DOC]: renombrar un objeto o variable entre versiones puede invalidar guardados, y no ofrece migraciones [DOC: no las documenta].
- Nuestra fuente de verdad es el estado de los módulos; las instancias son presentación y se recrean.
- Los objetos personalizados no se serializan del todo [DOC].

Save State podría usarse más adelante para checkpoints en memoria o depuración; no es parte del diseño.

## 2. Obligaciones de cada módulo

| Función del contrato | Qué hace |
|---|---|
| `Modulo.ExportState()` (expresión de texto) | Devuelve `ToJSON` de su contenedor de estado persistente [DOC: `ToJSON`] |
| `Modulo.ImportState(json, stateVersion)` (acción) | Valida, migra si `stateVersion` < actual, y reemplaza su estado. Result `OK` o `ERR_INVALID_SAVE` |
| `Modulo.Reset()` (acción) | Estado vacío inicial según configuración |

Usar **texto** como formato de intercambio evita depender de cómo pasar variables entre extensiones (pendiente POC-01): los parámetros y retornos de texto están documentados [DOC].

## 3. Esquema del documento [PROPUESTA, formato del framework]

```json
{
  "format": "tf-save",
  "saveSchemaVersion": 1,
  "frameworkVersion": "0.1.0",
  "profileId": "sandbox",
  "profileVersion": 1,
  "savedAtRealTime": "texto con fecha/hora real",
  "summary": { "day": 12, "money": 1530 },
  "core":   { "stateVersion": 1, "state": { "nextEntityId": 431, "entities": {} } },
  "clock":  { "stateVersion": 1, "state": { "tick": 18234 } },
  "world":  { "stateVersion": 1, "state": { "occupancy": {} } },
  "modules": {
    "Economy":  { "stateVersion": 1, "state": { } },
    "Building": { "stateVersion": 2, "state": { } }
  }
}
```

- `summary` sirve para la pantalla de cargar partida sin parsear todo.
- Solo aparecen los módulos activos en el momento de guardar.

## 4. Versionado

Tres niveles independientes:

| Versión | Cambia cuando | Migración la hace |
|---|---|---|
| `saveSchemaVersion` | Cambia la envoltura del documento | Save |
| `stateVersion` de cada módulo | Cambia el formato del estado de ese módulo | El propio módulo, en `ImportState` |
| `profileVersion` | Cambia el contenido/perfil de forma incompatible (ids renombrados o retirados) | Tabla `idRenames` del perfil + política de contenido eliminado ([datos § 7](../03-estandares/datos-y-estado.md#7-ciclo-de-vida-de-las-definiciones-r-13)) |

Migraciones **paso a paso** (`v1→v2`, `v2→v3`…), nunca saltos directos; cada paso documentado en la ficha del módulo. Ids de definición renombrados → tabla `idRenames` en el perfil, aplicada al cargar.

## 5. Flujo de guardado

1. Solo en **punto estable**: entre ticks, fuera de transiciones (recomendación oficial de guardar en puntos estables [DOC]).
2. Construir el documento (Core, Clock, World, módulos activos en orden).
3. Escribir en la clave temporal `slotN.tmp`.
4. Releer, convertir con `JSONToVariableStructure2` [DOC] y comprobar `format` y versión.
5. Copiar la anterior `slotN` a `slotN.bak` y escribir `slotN`.
6. Publicar `Save.Completed` o `Save.Failed`.

Si Storage tiene límites de tamaño por plataforma: HIPÓTESIS, medir en POC-06 (PC, web, Android).

## 6. Flujo de carga y recuperación

```
Leer slotN → ¿parsea? ──no──► probar slotN.bak ──no──► Error "guardado dañado" (no se borra nada)
        │sí
¿format == "tf-save" y saveSchemaVersion ≤ actual? ──no──► Error "guardado de una versión más nueva"
        │sí
Migrar envoltura → aplicar idRenames → validar que todo defId referenciado existe (política de datos § 7) → para cada módulo activo:
        ¿hay sección? ─sí─► ImportState(json, stateVersion)
                      ─no─► Reset() (módulo nuevo desde que se guardó) + aviso
Secciones de módulos ahora inactivos → se conservan aparte y se reescriben al guardar (no se pierden)
Validar referencias (EntityIds conocidos por Core) → Recrear presentación → Clock en pausa
```

- Nunca se sobrescribe un guardado que no se pudo cargar.
- Cargar es "todo o nada": si un módulo devuelve `ERR_INVALID_SAVE`, se restaura el estado anterior (o se vuelve al menú) y se informa.

## 7. Opciones del jugador

Separadas de las partidas: Storage `tf_settings` con volúmenes, idioma, velocidad por defecto. Su propio `settingsVersion`.

## 8. Claves de Storage [PROPUESTA]

| Storage | Grupo | Contenido |
|---|---|---|
| `tf_<profileId>_saves` | `slot1`, `slot1.bak`, `slot1.tmp`, `autosave`… | Documento JSON como texto |
| `tf_settings` | `settings` | Opciones del jugador |

Cambiar estos nombres hace perder el acceso a guardados anteriores: congelarlos al publicar el primer juego.

## 9. Pruebas obligatorias

Guardar → cerrar → abrir → cargar; cargar guardado de versión anterior; guardado dañado a mano; módulo desactivado entre guardado y carga; módulo nuevo añadido; guardado que referencia una definición renombrada, `deprecated` o eliminada (R-13). Ver [validación](../06-proceso/validacion.md).

## Relacionado

- [Estándares de datos](../03-estandares/datos-y-estado.md) · [ADR-0006](../07-adr/ADR-0006-persistencia-por-snapshots.md) · [Investigación § Persistencia](../01-investigacion/gdevelop-capacidades.md#6-persistencia)
