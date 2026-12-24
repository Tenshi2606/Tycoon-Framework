# ADR-0008: Cuadrícula lógica propia y movimiento libre en espacio mundo

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Fecha | 2026-12-11 |
| Validación requerida | POC-05 (alineación con la navegación) |

## Contexto
Construcción en cuadrícula y movimiento libre son requisitos confirmados (ADR-0001). Los tilemaps de GDevelop solo admiten tiles cuadrados y sus IDs dependen del atlas [DOC].

## Opciones consideradas
1. **Usar el tilemap como verdad** de ocupación. Acopla reglas a la presentación y a IDs de atlas.
2. **Cuadrícula lógica propia en World** (aritmética, mapa de ocupación por celda), con tilemaps y sprites como presentación.

## Decisión
Opción 2. Una sola capa de ocupación de objetos; zonas etiquetadas; footprints rectangulares con rotación discreta y ancla en la esquina superior izquierda rotada.

## Consecuencias
Objetos sobre objetos requerirán un ADR. Conectividad (no bloquear accesos) se difiere.

## Relacionado
[Mundo y construcción](../04-sistemas/mundo-y-construccion.md)
