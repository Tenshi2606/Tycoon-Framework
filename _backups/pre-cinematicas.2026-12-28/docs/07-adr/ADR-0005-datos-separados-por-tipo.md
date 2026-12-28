# ADR-0005: Separación de tipos de datos y convenciones de IDs

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Fecha | 2026-12-11 |
| Validación requerida | Revisión del usuario (el mecanismo de carga es D-01, aparte) |

## Contexto
Mezclar definiciones, configuración y estado hace los guardados frágiles y el contenido difícil de mantener.

## Decisión
- Cinco tipos: Definitions, Configuration, Runtime State, Save Data, Presentation, con las reglas de [estándares de datos](../03-estandares/datos-y-estado.md).
- IDs de definición `tipo.nombre_snake`; EntityIds enteros emitidos por Core; prefijo `TF_` para piezas del framework en GDevelop; identificadores técnicos en inglés y documentación en español ([ADR-0012](ADR-0012-idioma-identificadores-y-documentacion.md), Approved).
- Nada derivable se guarda; las definiciones no se copian al estado.

- IDs de definición estables y política de contenido eliminado (`deprecated`, `idRenames`) para no invalidar partidas guardadas (R-13, [datos § 7](../03-estandares/datos-y-estado.md#7-ciclo-de-vida-de-las-definiciones-r-13)).

## Consecuencias
Validación en Boot y, más adelante, validador externo en `tools/`.

## Relacionado
[Estándares de datos](../03-estandares/datos-y-estado.md)
