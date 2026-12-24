# CLAUDE.md — Tycoon Framework

Guía permanente para sesiones de Claude Code. Es un resumen: el detalle está en `docs/` (índice en [docs/README.md](docs/README.md)).

## Qué es

Framework reutilizable para juegos Tycoon/gestión **2D top-down, pixel art, en GDevelop** (PC primero, móvil después). No es un juego. El Bar Simulator será el primer consumidor, pero **nada del Core ni de los módulos puede contener reglas o conceptos de un juego concreto**. Visión: [docs/00-vision/vision-y-alcance.md](docs/00-vision/vision-y-alcance.md).

## Estado actual

- **Fase 3 (construcción) en curso.** Etapa A (fundación) implementada en `Tycoon Framework.json`: extensión `TF_Core` v0.1.0 (arranque, registro, dependencias, estados, configuración, diagnóstico), módulos de ejemplo `TF_ExampleCounter` y `TF_ExampleReporter`, eventos externos `TF_Wiring`, variable global `TF_Profile` y escena inicial `TF_Demo`. **Generado y validado de forma estática; pendiente de su primera ejecución en el editor** ([guía de uso § 2](docs/08-guias/uso-del-framework.md#2-cómo-probar-la-demo)). Siguiente: Clock y Flow (Etapa B). Roadmap: [docs/06-proceso/roadmap.md](docs/06-proceso/roadmap.md).
- El usuario delegó en la Fase 3 las decisiones técnicas internas y reversibles (incluidas D-02 y D-04: ADR-0013, ADR-0014). Las decisiones importantes se documentan en un ADR con estado **Accepted**.
- Proyecto GDevelop: `Tycoon Framework.json`, 5.6.289, un solo archivo, dentro de OneDrive, sin Git (el usuario pidió no usar Git ni mover el proyecto por ahora). **Copia de seguridad antes de cada cambio importante** en `_backups/`. POC-01 tiene diseño y guía, sin ejecutar.
- Decisiones abiertas y riesgos: [docs/06-proceso/pendientes-y-riesgos.md](docs/06-proceso/pendientes-y-riesgos.md).

## Arquitectura (Proposed; ver ADR)

Capas: **Engine Layer** (escenas, eventos externos de cableado `TF_Loop`/`TF_Wiring`) → **Core** (Boot, Bus, Clock, Data, Entities, World, Save, Input, Assets, Presentation) → **Shared Modules** (Economy, Inventory, Building, Facilities, Agents, Customers, Orders, Production, Employees, Progression, Objectives, Statistics, Suppliers, CalendarEvents) → **Game Profile** (datos) → **Game Content** (datos).
Cada módulo es **una extensión** con contrato público y estado en sus variables globales de extensión (ADR-0013, ADR-0014); el Core es la extensión `TF_Core`. `TF_Wiring` registra, inicializa y hace tick de los módulos en orden explícito. Cómo usarlo y añadir módulos: [guía de uso](docs/08-guias/uso-del-framework.md).
Documentos: [arquitectura](docs/02-arquitectura/arquitectura-general.md) · [core](docs/02-arquitectura/core.md) · [módulos](docs/02-arquitectura/modulos.md) · [contratos](docs/02-arquitectura/contratos.md).

## Principios obligatorios

1. **Propiedad del estado:** cada módulo es dueño lógico de su estado, se almacene donde se almacene; nadie lee ni escribe variables de otro módulo. Solo commands y queries de su contrato.
2. **Comunicación:** Commands (acciones) cambian · Queries (condiciones/expresiones) leen · Events (cola del Bus, se leen en el tick siguiente) informan · Results (`OK`/`ERR_*`) tras cada command.
3. **Dependencias:** solo hacia abajo y declaradas en el manifiesto; integraciones opcionales por eventos o `IsModuleActive`; sin ciclos. Un módulo desactivado no se inicializa ni se actualiza.
4. **Data-driven:** Definitions, Configuration, Runtime State, Save Data y Presentation separados ([estándares](docs/03-estandares/datos-y-estado.md)). Nada de valores de juego incrustados en la lógica.
5. **Un solo reloj:** las reglas de negocio usan solo el Clock (ticks). Prohibido usar `TimeDelta()`, temporizadores del motor o `Wait` para simulación ([reloj](docs/04-sistemas/simulacion-y-reloj.md)).
6. **La presentación no es la verdad:** instancias y tilemaps se recrean desde el estado.
7. **Pequeño antes que genérico:** no añadir capas, módulos ni abstracciones sin un caso real y un ADR.

## Convenciones clave

Identificadores técnicos en inglés, documentación en español (ADR-0012, Approved). Prefijo `TF_` para extensiones, eventos externos, variables y objetos del framework. Módulos PascalCase. Commands `Modulo.Verbo`, eventos `Modulo.Participio`, resultados `OK`/`ERR_MAYUSCULAS`. IDs de definición `tipo.nombre_snake`. EntityId entero emitido por Core. Tabla completa: [estándares § 2](docs/03-estandares/datos-y-estado.md#2-convenciones-de-nombres).

## Restricciones de GDevelop

- **No inventar** acciones, condiciones, expresiones ni métodos `gdjs`. Fuente: wiki oficial (referencia con "internal type"), código de GDevelop o instrucciones existentes en el proyecto. Comprobar que existen en la versión del proyecto. Usar la skill `gdevelop-expert` si está disponible.
- Distinguir [DOC] / [PROBADO] / [PROPUESTA] / [HIPÓTESIS]. No apoyar una implementación en una [HIPÓTESIS] sin su POC: [investigación](docs/01-investigacion/gdevelop-capacidades.md).
- Eventos nativos primero; JavaScript solo dentro de funciones de extensión y justificado (ADR-0011). No usar `localStorage` directo: Storage.
- **Editar el JSON del proyecto:** el usuario puede tener el proyecto abierto en GDevelop; avisar de que lo cierre sin guardar y lo reabra. Validar siempre: JSON válido, referencias, número de parámetros y nombres de variables en su ámbito (el validador estático y el generador están fuera del proyecto, en la carpeta compartida del entorno de Claude: `tycoon-framework-build/`). Separar en los informes lo validado estáticamente de lo ejecutado en el editor.
- Pathfinding: nunca "Move to a position" cada fotograma.
- Assets: solo recursos importados en el proyecto, resueltos por el [Asset Registry](docs/04-sistemas/assets.md); no cargar archivos arbitrarios por ruta.
- Editar el JSON del proyecto solo con parser, cambio mínimo, sin reordenar eventos ni claves, con GDevelop cerrado, y declarar que falta probarlo en el editor.

## Reglas de modificación de archivos

- Tocar solo los archivos listados en la tarea. Hallazgos fuera de alcance → anotarlos, no arreglarlos.
- **No borrar** archivos. No sobrescribir un documento sin leerlo antes.
- No renombrar objetos, variables, eventos externos ni funciones sin buscar todas las referencias y pedir aprobación.
- Refactors que crucen módulos o contratos → ADR + tarea propia.
- Cambiar un contrato público → actualizar [contratos](docs/02-arquitectura/contratos.md)/ficha del módulo y subir `contractVersion`.
- Nadie salvo el usuario marca documentos o ADR como **Approved**.

## Flujo de trabajo

1. Leer este archivo, la ficha de tarea (`docs/tareas/`, [plantilla](docs/plantillas/tarea.md)) y los documentos que enlaza ([mapa de consulta](docs/06-proceso/guia-claude-code.md#2-mapa-de-consulta-rápida)).
2. Comprobar que no depende de una decisión abierta o POC pendiente.
3. Inspeccionar el estado real del proyecto antes de proponer cambios.
4. Plan breve; pedir confirmación si toca contratos o archivos no listados.
5. Implementar el mínimo; validar; actualizar documentación; commit en la rama de la tarea.
Detalle y Git: [metodología](docs/06-proceso/metodologia.md).

## Validación

Niveles V0–V4 y POC: [validación](docs/06-proceso/validacion.md). Todo informe separa lo **verificado estáticamente** de lo **pendiente de probar en GDevelop**. JSON válido ≠ juego funcionando.

## Incertidumbre y autonomía controlada

- Si algo no se puede verificar: decirlo, marcarlo [HIPÓTESIS] y proponer cómo comprobarlo.
- Contradicción entre documentos: manda el ADR aprobado más reciente; si no hay, preguntar.
- Documentación vs proyecto real: el proyecto real es el hecho; actualizar la documentación o preguntar.
- Permisos detallados (qué hacer sin preguntar, qué preguntar, qué nunca): [guía de Claude Code § 5](docs/06-proceso/guia-claude-code.md#5-autonomía-controlada).

## Informe final de cada sesión

Qué se inspeccionó · qué se cambió · qué se verificó y cómo · qué falta probar en GDevelop · supuestos · documentos actualizados.
