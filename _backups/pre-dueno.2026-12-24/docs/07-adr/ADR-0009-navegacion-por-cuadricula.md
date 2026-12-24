# ADR-0009: Navegación con pathfinding por cuadrícula alineado con World

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Fecha | 2026-12-11 |
| Validación requerida | POC-05 |

## Contexto
- Pathfinding por cuadrícula: celda virtual y offset configurables, obstáculos infranqueables o con coste, caja envolvente, diagonales y suavizado; no llamar "Move to" cada fotograma [DOC].
- Navmesh: más preciso, pero se reconstruye al cambiar obstáculos y puede saltar fotogramas [DOC].

## Opciones consideradas
1. **Grid pathfinding** alineado con la cuadrícula de construcción.
2. **Navmesh.**
3. **Pathfinding propio** (A* en eventos o JS). Innecesario mientras los comportamientos oficiales basten.

## Decisión
Opción 1, con cola de peticiones de ruta con presupuesto por fotograma. Navegación, comportamiento (FSM) y reservas (Facilities) separados.

## Riesgos y pruebas
Recalcular rutas tras colocar obstáculos en tiempo de ejecución, detección de ruta imposible y coste con 25/50/100 agentes (POC-05).

## Relacionado
[NPC y navegación](../04-sistemas/npc-y-navegacion.md)
