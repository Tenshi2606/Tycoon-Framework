# ADR-0011: JavaScript solo en funciones de extensión y justificado

| Campo | Valor |
|---|---|
| Estado | Deprecated: sustituido por [ADR-0016](ADR-0016-modulos-en-archivos-javascript.md) para el código nuevo |
| Fecha | 2026-12-11 |
| Validación requerida | Revisión del usuario |

## Contexto
Los eventos JavaScript dan acceso a `runtimeScene`, `gdjs` y, en funciones, a `eventsFunctionContext`; la wiki recomienda ponerlos dentro de extensiones [DOC]. El JS es más difícil de mantener por quien trabaja con eventos y puede usar APIs internas cambiantes.

## Decisión
- Eventos nativos por defecto.
- JS permitido solo dentro de funciones de extensión, con un comentario que diga qué hace y por qué no se usa eventos, y solo para: algoritmos que con eventos serían ilegibles (ordenación topológica, validaciones masivas), rendimiento **medido**, o APIs no expuestas a eventos.
- Prohibido `localStorage` u otras APIs del navegador para persistencia: se usa Storage.
- Cualquier método `gdjs` usado debe verificarse en el código fuente de la versión del proyecto.

## Relacionado
[Investigación § 12](../01-investigacion/gdevelop-capacidades.md#12-javascript)
