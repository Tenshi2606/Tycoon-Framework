# ADR-0001: Decisiones base confirmadas por el usuario

| Campo | Valor |
|---|---|
| Estado | Approved (confirmadas por el usuario en el encargo de la Fase 01) |
| Fecha | 2026-12-11 |
| Validación requerida | Ninguna |

## Contexto
El usuario fijó decisiones de producto y herramientas antes de diseñar la arquitectura.

## Decisión
GDevelop como motor; 2D top-down; pixel art; PC primero y móvil como compatibilidad futura; movimiento libre de personajes; construcción sobre cuadrícula configurable; simulación en tiempo real con pausa y aceleración; arquitectura modular, data-driven, escalable y de bajo mantenimiento; Git; Claude Pro + Claude Code con autonomía controlada. El framework es genérico: el Bar Simulator es su primer consumidor, no su modelo.

## Consecuencias
Todas las demás decisiones deben ser compatibles con estas. Cambiar alguna requiere un ADR nuevo aprobado por el usuario.

## Relacionado
[Visión y alcance](../00-vision/vision-y-alcance.md)
