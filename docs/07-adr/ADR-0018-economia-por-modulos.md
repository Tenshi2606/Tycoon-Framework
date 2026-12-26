# ADR-0018 — Economía viva repartida en módulos opcionales

| Campo | Valor |
|---|---|
| Estado | Accepted |
| Fecha | 2026-12-25 |
| Decide | Decisión interna y reversible, delegada por el usuario |

## Contexto

Los precios de compra eran fijos y la clientela solo dependía de la reputación. Se pidió oferta y demanda, competencia y una economía realista, sin que todos los juegos tengan que usarla.

## Decisión

- Cada parte es un módulo que se puede quitar en el perfil: `Market` (compra), `Demand` (clientela), `Rivals` (competencia), `Finance` (gastos), `Hiring` (candidatos) y `Lighting` (luz).
- Influyen en los demás solo con valores mejorables (`m.setBonus`) o con una consulta opcional. Sin ellos, el juego se comporta como antes.
- La caja nunca es negativa. Lo que no se puede pagar pasa a la deuda de `Finance`.
- El sueldo, el ánimo y los rasgos son de `Employees`. `Hiring` solo crea candidatos.

## Alternativas descartadas

- Un único módulo de economía: obligaba a usarlo todo o nada.
- Simular el local y los clientes de cada rival: mucho cálculo para algo que no se ve.

## Consecuencias

- Noticias, ciclos, rivales y rasgos se añaden editando datos.
- `Employees` pasa a la versión 3 y convierte las partidas anteriores.
- `dailyCost` queda a 0 en el bar, porque lo sustituye el alquiler de `Finance`.
- El equilibrio depende de más valores: hay que ajustarlo jugando.

## Relacionado
[ADR-0016](ADR-0016-modulos-en-archivos-javascript.md) · [Arquitectura implementada](../02-arquitectura/implementacion-js.md)
