# ADR-0002: Arquitectura en cinco capas

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Fecha | 2026-12-11 |
| Validación requerida | Revisión del usuario |

## Contexto
Se propusieron las capas Engine, Core, Shared Modules, Game Profile y Game Content. Hay que evitar tanto el monolito como la sobrearquitectura en un motor basado en eventos.

## Opciones consideradas
1. **Cinco capas tal cual**, con el Engine Layer como capa de lógica de adaptación. Contra: en GDevelop no hay "adaptadores" naturales; duplicaría funciones.
2. **Cinco capas con Engine Layer como cableado** (escenas, eventos externos de bucle y cableado, comportamientos de enlace) y Core reducido a lo universal.
3. **Tres capas** (motor, framework, juego). Contra: mezcla datos de perfil con contenido y módulos opcionales con Core.

## Decisión
Opción 2. Dependencias solo hacia abajo; el Engine Layer invoca a Core y módulos porque en GDevelop la ejecución nace en las escenas. Perfil y contenido son solo datos.

## Consecuencias
- El Core no conoce módulos ni temática; los módulos no conocen juegos.
- Las reglas propias de un juego van en módulos de juego (ver perfiles § 4).

## Relacionado
[Arquitectura general](../02-arquitectura/arquitectura-general.md)
