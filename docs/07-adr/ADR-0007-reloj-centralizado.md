# ADR-0007: Reloj centralizado con ticks fijos y acumulador

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Fecha | 2026-12-11 |
| Validación requerida | POC-04 |

## Contexto
- `TimeDelta()`, temporizadores y `Wait` respetan la escala de tiempo de la escena; escala 0 pausa todo lo basado en tiempo [DOC]. Existe escala de tiempo por capa [DOC].
- Necesitamos pausa y aceleración sin que la UI se congele y sin relojes por módulo.

## Opciones consideradas
1. **Escala de tiempo de escena** para pausa/velocidad. Afecta también a UI y tweens.
2. **Cada módulo usa TimeDelta × velocidad.** Relojes dispersos e inconsistentes.
3. **Clock central con ticks fijos y acumulador**, escala de escena en 1, escala de la capa `World` igual a la velocidad para el movimiento visual.

## Decisión
Opción 3. Prohibido usar temporizadores del motor o `Wait` para reglas de negocio.

El reloj separa cuatro parámetros independientes: frecuencia de actualización, escala de simulación, resolución del calendario y actualización visual ([reloj § 2](../04-sistemas/simulacion-y-reloj.md#2-cuatro-parámetros-independientes-d-07)). Sus valores no se fijan antes de POC-04 (D-07).

## Riesgos y pruebas
Que el pathfinding y las animaciones respeten la escala de la capa (POC-04). Alternativa: escalar la velocidad de los agentes.

## Relacionado
[Simulación y reloj](../04-sistemas/simulacion-y-reloj.md)
