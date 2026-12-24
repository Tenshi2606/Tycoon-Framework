# Visión y alcance del Tycoon Framework

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Propósito | Definir qué es el framework, para quién es y qué queda fuera. |
| Alcance | Todo el proyecto. No describe soluciones técnicas (ver arquitectura). |
| Última revisión | 2026-12-11 (Fase 01) |

## 1. Qué es

Un **framework reutilizable para construir juegos Tycoon/gestión 2D top-down en GDevelop**. No es un juego. Proporciona:

- Un **Core** de infraestructura sin temática (arranque, reloj, persistencia, comunicación, mundo en cuadrícula, entrada, assets).
- Un catálogo de **módulos compartidos opcionales** (economía, inventario, construcción, clientes, pedidos, producción, empleados…).
- Un mecanismo de **perfil de juego** que selecciona módulos y configuración.
- Una convención de **contenido** (definiciones de datos) que cada juego aporta.

## 2. Juegos objetivo

Bar Simulator (primer consumidor), Shop Simulator, Restaurant Simulator, Hotel Simulator y otros simuladores de negocio.
**Regla:** nada del Core ni de los módulos puede conocer conceptos de un juego concreto (p. ej. "cerveza", "barra", "habitación"). Eso vive en el perfil y en el contenido.

## 3. Decisiones confirmadas por el usuario

Estas decisiones no se reabren sin un ADR nuevo (ver [ADR-0001](../07-adr/ADR-0001-decisiones-base-confirmadas.md)).

| Tema | Decisión |
|---|---|
| Motor | GDevelop (proyecto actual: 5.6.289) |
| Perspectiva | 2D top-down |
| Estilo visual inicial | Pixel art |
| Plataforma | PC primero; móvil como compatibilidad futura |
| Movimiento de personajes | Libre (no por casillas) |
| Construcción | Sobre cuadrícula configurable |
| Simulación | Tiempo real con pausa y aceleración |
| Arquitectura | Modular, data-driven, escalable, de bajo mantenimiento |
| Control de versiones | Git |
| Desarrollo asistido | Claude Pro + Claude Code, con autonomía controlada |

## 4. Objetivos

1. Poder arrancar un juego nuevo activando módulos y escribiendo contenido, sin tocar el Core.
2. Mantener una arquitectura **pequeña y verificable** en GDevelop: preferimos pocas piezas bien definidas a muchas abstracciones.
3. Guardados versionados que sobrevivan a actualizaciones del juego.
4. Rendimiento aceptable en PC con decenas de NPC; camino viable hacia móvil.
5. Documentación que permita a Claude Code trabajar con seguridad y sin reinventar decisiones.

## 5. No objetivos (por ahora)

- Multijugador, red o servidores.
- Editor visual propio de contenido (se usarán archivos de datos y el editor de GDevelop).
- IA compleja (planificadores, utilidad avanzada) antes de necesitarla.
- 3D, isometría o vistas laterales.
- Modding por parte de jugadores.
- Soporte a cualquier archivo externo arbitrario en tiempo de ejecución (ver [assets](../04-sistemas/assets.md)).

## 6. Criterios de éxito del framework

- Un perfil "sandbox genérico" (sin temática) arranca, simula, guarda y carga usando solo Core + módulos base.
- El Bar Simulator se construye con un perfil propio y contenido propio sin modificar el Core.
- Desactivar un módulo en el perfil impide que se inicialice y que se actualice, sin errores.
- Un guardado de la versión N se carga en la versión N+1 mediante migraciones.

## Relacionado

- [Arquitectura general](../02-arquitectura/arquitectura-general.md)
- [Roadmap](../06-proceso/roadmap.md)
- [Índice de documentación](../README.md)
