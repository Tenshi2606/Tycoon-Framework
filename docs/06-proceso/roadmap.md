# Roadmap

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Propósito | Ordenar las fases respetando dependencias técnicas. |
| Alcance | Desde la documentación hasta el primer juego. Sin fechas: se avanza por criterios de salida. |

## Estado a 2026-12-28

| Hecho | Siguiente |
|---|---|
| Core y 38 módulos en JavaScript, con pruebas automáticas | Probar en el editor y ajustar el equilibrio jugando |
| Intro, menú, opciones, dos idiomas, guardado | Probar la zona de trabajo y los empleados en partidas largas |
| Empleados, almacén, mejoras, niveles, objetivos, ampliaciones y cámara; en v0.4.0, dueño, creación del negocio, muros, clima, efectos, investigación, préstamos, encargos y sucesos; en v0.5.0, mercado, demanda, rivales, cuentas, candidatos con rasgos, iluminación y control táctil; en v0.6.0, cinemáticas, edificio con muros y puerta, fichas de receta, clientes fieles, logros, ayuda y deshacer | Probar en un teléfono, arte definitivo, música de juego y exportación de escritorio |

Las fases 3 a 6 se construyeron juntas, por petición del usuario. La tabla de abajo es el plan original.

## Fases

| Fase | Objetivo | Entradas | Entregables | Criterio de salida |
|---|---|---|---|---|
| **1. Documentación y contratos** | Fundación documental | — | `docs/`, ADR, `CLAUDE.md` | Usuario revisa; ADR-0001 aprobado; resto Proposed |
| **2. Viabilidad** | Resolver hipótesis críticas. Estado: auditoría hecha ([auditoría](auditoria-fase2.md)); [POC-01](../poc/POC-01-modularidad.md) diseñada, pendiente de revisión y autorización para ejecutarla | Fase 1 | Informes POC-01…08, ADR actualizados, D-01/02/04/05/06/07/08/09 decididas | ADR-0003/0004/0006/0007/0009/0010 Approved o reemplazados |
| **3. Core mínimo** *(hecho en JavaScript; ver [implementación](../02-arquitectura/implementacion-js.md))* | Infraestructura que arranca y simula vacío | Fase 2 | Servicios Boot, Bus, Entities, Data, Clock, World, Save (sin migraciones aún) e Input básico, en las extensiones que decida D-02; escenas `Boot`/`Game`; perfil `sandbox` vacío | Arranca, pausa/acelera, guarda/carga un estado vacío, valida un perfil con error intencionado |
| **4. Primeros módulos** | Reglas genéricas base | Fase 3 | Economy, Inventory, Building, Facilities, Agents; Assets y Presentation mínimos | Sandbox: colocar objetos con coste, NPC que reservan y usan estaciones, guardar/cargar |
| **5. Integración y validación** | Bucle de negocio genérico | Fase 4 | Customers, Orders, Production, Statistics; migraciones de guardado; validador de datos en `tools/` | Escenarios R1/R2 cumplidos; desactivar cada módulo opcional no rompe nada |
| **6. Perfil de juego** | Demostrar que el framework es genérico | Fase 5 | Perfil `sandbox` completo + perfil `bar` con contenido mínimo; D-03 decidida | El perfil `bar` funciona sin cambios en Core ni módulos |
| **7. Primer juego** | Bar Simulator | Fase 6 | Proyecto/rama del juego según D-03 | Planificación propia del juego |

Módulos tardíos (Employees, Progression, Objectives, Suppliers, CalendarEvents) se incorporan en la Fase 5 o se planifican con el Bar Simulator según su necesidad real.

## Dependencias clave

```
POC-08 (Git/multiarchivo) ─► todo trabajo en el proyecto GDevelop
POC-01 (diseño listo; requiere proyecto desechable, no Git) ─► D-02 y D-04 ─► forma de los módulos (Fase 3)
POC-02 ─► Data (Fase 3)
POC-06 ─► Save (Fase 3)
POC-04, POC-05 ─► Clock fino, Agents (Fases 3-4)
POC-03 ─► Bus (Fase 3)
```

## Relacionado

- [Metodología](metodologia.md) · [Validación](validacion.md) · [Pendientes y riesgos](pendientes-y-riesgos.md)
