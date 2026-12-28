# CLAUDE.md — Tycoon Framework

Guía permanente para sesiones de Claude Code. Es un resumen: el detalle está en `docs/` (índice en [docs/README.md](docs/README.md)).

## Qué es

Framework reutilizable para juegos Tycoon/gestión **2D top-down, pixel art, en GDevelop** (PC primero, móvil después). No es un juego. El Bar Simulator será el primer consumidor, pero **nada del Core ni de los módulos puede contener reglas o conceptos de un juego concreto**. Visión: [docs/00-vision/vision-y-alcance.md](docs/00-vision/vision-y-alcance.md).

## Estado actual

- **v0.6.0 en JavaScript:** core, 38 módulos (gestión del local, personal con rasgos, dueño opcional, mercado con oferta y demanda, rivales, cuentas, clima, iluminación, sucesos, investigación, clientes fieles, logros, cinemáticas y más), efectos visuales con datos, interfaz para PC y móvil, intro, menú con tres partidas, opciones, dos idiomas, guardado y Bar Simulator jugable. Probado con pruebas automáticas y exportado y jugado en el navegador con GDevelop 5.7.290. Falta la vista previa desde el editor, un teléfono real y la exportación de escritorio. Siguiente: [roadmap](docs/06-proceso/roadmap.md).
- El usuario delegó las decisiones técnicas internas y reversibles. Las importantes van en un ADR con estado **Accepted**.
- `Tycoon Framework.json` se guardó con 5.6.289; el editor instalado es 5.7.290. Hay repositorio Git: no tocar su historial ni su configuración, y no hacer commit sin que lo pida. **Copia en `_backups/` antes de cada cambio importante** del JSON.
- `Lost Signal/` es una copia de solo lectura con su propio Git: no modificarla ni añadirla a este repositorio.
- La Etapa A en eventos (`TF_Core` y demás) se quitó el 2026-12-24. Sigue en Git y en `_backups/`. Después de añadir archivos: `tools\run.cmd sync`, con GDevelop cerrado.
- Decisiones abiertas y riesgos: [docs/06-proceso/pendientes-y-riesgos.md](docs/06-proceso/pendientes-y-riesgos.md).

## Arquitectura (ADR-0016)

`src/core` (kernel, contenido, idiomas, Clock, World) → `src/modules` (reglas reutilizables) → `src/presentation` (pantallas, dibujo, sonido, disco). Datos en `content/framework` y `content/<juego>`. La extensión `TycoonFramework` carga los `.js` y cada escena llama a `TycoonFramework::Run(perfil, pantalla)`.
Solo `src/presentation` puede usar el motor. Ni el core ni los módulos pueden nombrar nada del bar.
Leer antes de tocar: [implementación](docs/02-arquitectura/implementacion-js.md) (manda sobre el resto de `docs/02` a `docs/05`) · [crear un módulo](docs/08-guias/crear-un-modulo.md) · [añadir contenido](docs/08-guias/anadir-contenido.md).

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
- La lógica va en archivos `.js` de `src/`, registrados en la extensión `TycoonFramework` (ADR-0016). No usar `localStorage` directo: Storage.
- **Editar el JSON del proyecto:** el usuario puede tener el proyecto abierto en GDevelop; avisar de que lo cierre sin guardar y lo reabra. Validar siempre: JSON válido, referencias, número de parámetros y nombres de variables en su ámbito (`tools\run.cmd validate` y `tools\run.cmd test`, con el Node que trae GDevelop). Separar en los informes lo validado estáticamente de lo ejecutado en el editor.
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
