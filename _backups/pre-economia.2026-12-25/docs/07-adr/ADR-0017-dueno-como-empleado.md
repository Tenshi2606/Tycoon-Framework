# ADR-0017 — El dueño es un empleado con papel propio

| Campo | Valor |
|---|---|
| Estado | Accepted |
| Fecha | 2026-12-24 |
| Decide | Decisión interna y reversible, delegada por el usuario |

## Contexto

Cada juego debe poder elegir si el jugador es un personaje que trabaja o solo dirige. Antes, las órdenes del jugador se cumplían al instante.

## Decisión

- El dueño es una entrada de `employees` con `"owner": true`. Usa el mismo movimiento, tareas, cansancio y experiencia que el resto. No se contrata, no cobra y no ocupa puesto.
- El módulo `Owner` guarda el papel elegido (`roles`) y convierte las órdenes del jugador en encargos (`Employees.Assign`).
- Sin el módulo `Owner`, las órdenes siguen siendo inmediatas.

## Alternativas descartadas

- Un módulo de jugador con su propio movimiento y tareas: repetía el de empleados.
- Mover al personaje con el teclado: WASD ya mueve la cámara y no sirve en móvil.

## Consecuencias

- Una tarea nueva sirve para el dueño y para el personal.
- Un juego decide con datos: un solo papel en `roles` quita la elección de la pantalla de creación.
- Las partidas anteriores cargan y el dueño entra con el primer papel de la lista.

## Relacionado
[ADR-0016](ADR-0016-modulos-en-archivos-javascript.md) · [Arquitectura implementada](../02-arquitectura/implementacion-js.md)
