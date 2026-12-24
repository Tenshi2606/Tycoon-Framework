# ADR-0004: Commands/Queries síncronos, Events por cola con doble buffer

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Fecha | 2026-12-11 |
| Validación requerida | POC-01, POC-03 |

## Contexto
Los módulos deben colaborar sin modificar el estado de otros y sin dependencias circulares. GDevelop no tiene un bus de mensajes nativo documentado ni llamadas dinámicas por nombre [HIPÓTESIS: no encontrado].

## Opciones consideradas
1. **Solo llamadas directas.** Simple; acopla módulos opcionales (Economy tendría que conocer Statistics).
2. **Solo eventos.** Desacopla, pero un command necesita respuesta inmediata.
3. **Mixto:** commands (acciones) y queries (condiciones/expresiones) síncronos hacia dependencias declaradas; eventos de dominio en una cola del Bus con doble buffer, consumidos en el tick siguiente; Results como "último resultado" del módulo.

## Decisión
Opción 3.

## Consecuencias
- Latencia de un tick para reacciones a eventos (aceptable).
- Cada consumidor recorre la cola filtrando por tipo: coste a medir (POC-03).
- No hay suscriptores dinámicos ni callbacks.

## Relacionado
[Contratos](../02-arquitectura/contratos.md)
