# Asset Registry

| Campo | Valor |
|---|---|
| Estado | Proposed (POC-07 pendiente) |
| Propósito | Referenciar recursos por IDs lógicos y resolverlos a lo que existe en el proyecto GDevelop. |
| Alcance | Servicio Assets (parte de `TF_Presentation`). |

## 1. Restricción del motor

- Los recursos (imágenes, audio, fuentes, vídeo) se **importan en el proyecto** y se exportan con el juego [DOC].
- Una ruta de recurso puede ser una URL descargada al arrancar [DOC], pero **no** asumimos que el juego pueda cargar en tiempo de ejecución cualquier archivo por su ruta.
- Los objetos (Sprite, Tilemap…) referencian recursos por nombre; las animaciones viven dentro del objeto.

Por tanto el registro **no carga archivos**: traduce un ID lógico a un **objeto + animación** o a un **recurso de audio** que ya existen en el proyecto.

## 2. Modelo

```json
{
  "sprite.table_2x1":   { "object": "TF_PlaceableSprite", "animation": "table_2x1", "rotations": "animation_suffix" },
  "sprite.customer_a":  { "object": "TF_AgentSprite",     "animation": "customer_a" },
  "icon.table_2x1":     { "object": "TF_Icon",            "animation": "table_2x1" },
  "sfx.cash_register":  { "audio": "cash_register.wav",   "channel": "Sfx" },
  "music.main_theme":   { "audio": "main_theme.ogg",      "channel": "Music" }
}
```

Estrategia [PROPUESTA]: **pocos objetos genéricos con muchas animaciones** (`TF_PlaceableSprite`, `TF_AgentSprite`, `TF_Icon`), seleccionando la animación por nombre. Ventajas: el código crea siempre el mismo objeto; añadir contenido = añadir animación + entrada en el registro.
Convención de rotación: `animation_suffix` → `table_2x1_0`, `table_2x1_90`…

**HIPÓTESIS (POC-07):**
- Cambiar la animación de un Sprite por **nombre** desde eventos.
- Crear un objeto cuyo nombre viene de un texto (si se necesita más de un objeto genérico).
- Coste de memoria de un Sprite con muchas animaciones vs varios objetos; precarga por objeto [DOC: acciones de precarga existen].

## 3. Validación

- En Boot: todo `presentation.*` de las definiciones apunta a un ID existente en el registro.
- Comprobar que la animación existe en el objeto: HIPÓTESIS (depende de POC-07). Si no es posible en eventos, el validador externo (`tools/`) compara el registro con el JSON del proyecto GDevelop.
- **Fallback**: ID desconocido → animación `missing` (sprite magenta visible) + aviso en el log. Nunca un fallo silencioso.

## 4. Pixel art

- El proyecto ya usa `scaleMode: nearest` y `pixelsRounding: true` (leído del `.json` del proyecto) → adecuado para pixel art.
- Recomendación de tamaño: sprites múltiplos de `cellSize`; evitar texturas ≥ 1024 px por la memoria de GPU [DOC].

## Relacionado

- [Estándares de datos](../03-estandares/datos-y-estado.md) · [Core § Presentation](../02-arquitectura/core.md#6-presentation-ui-y-audio)
