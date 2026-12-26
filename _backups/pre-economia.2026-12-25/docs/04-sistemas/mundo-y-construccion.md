# Mundo, cuadrícula y construcción

| Campo | Valor |
|---|---|
| Estado | Proposed (POC-05 pendiente) |
| Propósito | Definir coordenadas, cuadrícula, ocupación y reglas de colocación. |
| Alcance | Servicio World (Core) y módulo Building. La navegación está en [NPC y navegación](npc-y-navegacion.md). |

## 1. Dos espacios

| Espacio | Unidad | Quién lo usa |
|---|---|---|
| **Mundo** | píxeles de la capa `World` | Movimiento libre de personajes, cámara, presentación |
| **Celda** | enteros `(cx, cy)` | Construcción, ocupación, reglas de colocación, destinos de navegación |

Los personajes se mueven **libremente** en el espacio mundo; la cuadrícula solo gobierna construcción y ocupación.

## 2. Configuración de la cuadrícula (perfil)

| Clave | Ejemplo | Nota |
|---|---|---|
| `cellSize` | `32` | Píxeles por celda (celdas cuadradas, coherente con Simple Tilemap [DOC]) |
| `originX`, `originY` | `0`, `0` | Esquina superior izquierda de la celda (0,0) en el mundo |
| `widthCells`, `heightCells` | `40`, `30` | Límites del terreno |
| `zones` | ver §5 | Áreas con reglas (construible, no construible, exterior…) |

## 3. Conversión

```
WorldToCell:  cx = floor((x - originX) / cellSize)
              cy = floor((y - originY) / cellSize)
CellToWorld:  x = originX + (cx + 0.5) × cellSize      (centro de la celda)
              y = originY + (cy + 0.5) × cellSize
InBounds:     0 ≤ cx < widthCells  y  0 ≤ cy < heightCells
```

Expuestas como expresiones de `TF_World` (`World.CellX(x)`, `World.CellY(y)`, `World.CellCenterX(cx)`, `World.CellCenterY(cy)`) y condición `World.IsInBounds(cx, cy)`. Aritmética pura: no depende de APIs del motor.

El puntero en coordenadas de mundo se obtiene con `CursorX/CursorY` indicando la capa `World` [DOC].

## 4. Ocupación

- Mapa de ocupación propiedad de World: clave `"cx_cy"` → `EntityId` que ocupa la celda (ausente = libre).
- Una celda tiene **una** ocupación de "objeto". Suelo y paredes se tratan como **zonas** o como colocables especiales, no como segunda capa de ocupación, para no complicar el modelo. Si un juego necesita objetos sobre objetos (lámpara sobre mesa), se añadirá una capa adicional mediante ADR.
- Commands: `World.Occupy(entityId, cx, cy, w, h)`, `World.Release(entityId)`. Query: `World.IsFree(cx, cy, w, h)`, `World.OccupantAt(cx, cy)`.
- World no sabe qué es un mueble; solo sabe qué celdas están ocupadas y por qué entidad.

## 5. Zonas y límites

- Zonas rectangulares (lista de rectángulos en celdas) con una etiqueta: `buildable`, `blocked`, `entrance`, `outdoor`… Las etiquetas son datos del perfil/contenido.
- Las definiciones de colocables pueden exigir zonas (`requiresZone: "buildable"`).
- Zonas desbloqueables (ampliaciones del local) = Progression desbloquea una zona; World solo cambia su etiqueta mediante command.

## 6. Footprints y rotación

- `footprint: { w, h }` en celdas, con la rotación 0 como referencia.
- Rotación discreta: `0, 90, 180, 270`. Con 90/270 se intercambian `w` y `h`.
- **Celda ancla** = celda superior izquierda del rectángulo **ya rotado**. Así la validación siempre trabaja con un rectángulo alineado.
- Puntos de uso (para Facilities) se definen en coordenadas de celda relativas a la rotación 0 y se rotan con la misma regla.
- La presentación (sprite/animación por rotación) se resuelve por Assets: `sprite` + sufijo de rotación o animación por rotación. Pendiente de POC-07.

## 7. Validación de colocación (Building)

`Building.CanPlace(defId, cx, cy, rotation)` comprueba, en orden, y devuelve el **primer** error:
1. Definición existe y está desbloqueada (si Progression está activo) → `ERR_LOCKED`.
2. Rotación permitida → `ERR_INVALID_ROTATION`.
3. Rectángulo dentro de límites → `ERR_OUT_OF_BOUNDS`.
4. Zonas requeridas → `ERR_INVALID_ZONE`.
5. Celdas libres → `ERR_CELL_OCCUPIED`.
6. No bloquea un acceso obligatorio (p. ej. aislar la entrada) → `ERR_BLOCKS_PATH`. **Diferido:** requiere comprobar conectividad; se implementará cuando haga falta.
7. Coste asumible (si Economy activo) → `ERR_INSUFFICIENT_FUNDS`.

## 8. Colisiones independientes de la cuadrícula

- Las instancias colocadas llevan el comportamiento **Obstacle for pathfinding** [DOC] (o equivalente navmesh) para que los NPC las rodeen; las colisiones físicas entre personajes no son necesarias inicialmente.
- El obstáculo de pathfinding por cuadrícula usa la **caja envolvente** del objeto [DOC]: los sprites de colocables deben ajustarse al footprint, o usar un objeto de colisión invisible del tamaño del footprint.
- Los personajes **no** ocupan celdas.

## 9. Modo construcción (flujo)

```
BeginPlacement(defId) → fantasma sigue el puntero, ajustado a celda
                        color verde/rojo según CanPlace (query cada fotograma: es barata)
Rotate()              → siguiente rotación permitida
ConfirmPlacement()    → valida, cobra, crea entidad, ocupa celdas, publica Building.Placed
Cancel()              → descarta el fantasma
Remove(entityId)      → libera celdas, reembolso según config, publica Building.Removed
```

Construir durante la simulación en marcha está permitido; el perfil puede forzar pausa en modo construcción (`pauseWhileBuilding`).

## Relacionado

- [Core](../02-arquitectura/core.md) · [Módulos § Building](../02-arquitectura/modulos.md#building) · [NPC y navegación](npc-y-navegacion.md) · [Assets](assets.md)
