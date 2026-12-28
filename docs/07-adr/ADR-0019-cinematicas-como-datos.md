# ADR-0019 — Cinemáticas como datos

| Campo | Valor |
|---|---|
| Estado | Accepted |
| Fecha | 2026-12-28 |
| Decide | Decisión interna y reversible, delegada por el usuario |

## Contexto

Se pidió un sistema de cinemáticas para introducciones y sucesos que sirva a cualquier juego del género. La historia inicial era una lista de páginas propia del menú.

## Decisión

- Una cinemática es una entrada de `cinematics`: cuándo sale (`on`, `match`, `repeat`) y sus `steps`.
- El módulo `Cinematics` solo sabe cuáles están pendientes y cuáles se han visto, y lo guarda. No sabe dibujar.
- `presentation/movie.js` reproduce los pasos. El menú y el juego usan el mismo reproductor.
- Mientras dura, el negocio está en pausa. Sus personajes solo existen en el dibujo y no cambian las reglas.
- `create.story` del perfil pasa a ser el id de una cinemática.

## Alternativas descartadas

- Una escena de GDevelop por cinemática: no se vería el local del jugador y habría que programar cada una.
- Usar los personajes del módulo Agents: una cinemática podría alterar la partida.

## Consecuencias

- Se añade una cinemática sin programar y se puede quitar el módulo sin tocar nada más.
- Un paso solo hace lo que está en la lista de `movie.js`. Algo nuevo, como mover un mueble, necesita ampliar esa lista.

## Relacionado
[ADR-0016](ADR-0016-modulos-en-archivos-javascript.md) · [Añadir contenido](../08-guias/anadir-contenido.md#cinemáticas)
