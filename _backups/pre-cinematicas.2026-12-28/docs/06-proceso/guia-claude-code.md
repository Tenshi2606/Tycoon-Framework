# Guía de trabajo con Claude Code

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Propósito | Detallar cómo debe trabajar Claude Code en este proyecto. `CLAUDE.md` resume; este documento amplía. |
| Alcance | Sesiones de Claude Code (y cualquier agente) sobre este repositorio. |

## 1. Antes de empezar una sesión

1. Leer [CLAUDE.md](../../CLAUDE.md).
2. Leer la ficha de la tarea (o pedirla si no existe y la tarea no es trivial).
3. Leer **solo** los documentos que la tarea enlaza, más los ADR que afecten.
4. Comprobar en [pendientes y riesgos](pendientes-y-riesgos.md) que la tarea no depende de una decisión abierta. Si depende, parar e informar.

## 2. Mapa de consulta rápida

| Si vas a… | Lee primero |
|---|---|
| Crear o cambiar una extensión de módulo | [módulos](../02-arquitectura/modulos.md), [contratos](../02-arquitectura/contratos.md), ADR-0003 |
| Tocar el bucle de simulación o tiempos | [simulación y reloj](../04-sistemas/simulacion-y-reloj.md), ADR-0007 |
| Tocar colocación, cuadrícula o coordenadas | [mundo y construcción](../04-sistemas/mundo-y-construccion.md) |
| Tocar NPC | [NPC y navegación](../04-sistemas/npc-y-navegacion.md), ADR-0009 |
| Guardar/cargar | [persistencia](../04-sistemas/persistencia.md), ADR-0006 |
| Añadir datos o ids | [estándares de datos](../03-estandares/datos-y-estado.md) |
| Añadir sprites/sonidos | [assets](../04-sistemas/assets.md) |
| Configurar un juego | [perfiles](../05-perfiles/perfiles-de-juego.md) |
| Usar una función de GDevelop | [investigación](../01-investigacion/gdevelop-capacidades.md) + wiki oficial; skill `gdevelop-expert` si está disponible |

## 3. Investigación de APIs de GDevelop

- No usar nombres de acciones, condiciones, expresiones o métodos `gdjs` sin fuente: wiki oficial (referencia con "internal type"), código de GDevelop, o una instrucción ya existente en el proyecto.
- Comprobar que la función existe en la versión del proyecto (`gdVersion` en el JSON del proyecto).
- Registrar hallazgos nuevos en la [investigación](../01-investigacion/gdevelop-capacidades.md) con su etiqueta ([DOC], [PROBADO], [HIPÓTESIS]).

## 4. Edición del proyecto GDevelop

- Preferir que el usuario haga los cambios en el editor siguiendo instrucciones precisas cuando el cambio sea visual o de eventos complejos.
- Si se edita el JSON directamente: copia de seguridad o rama limpia, parser JSON (nunca regex), cambio mínimo, sin reordenar claves ni eventos, verificación estática después, y declarar que falta abrirlo y probarlo en GDevelop.
- Nunca editar el proyecto con GDevelop abierto sobre el mismo archivo (el editor podría sobrescribir el cambio): pedir al usuario que lo cierre o que recargue.

## 5. Autonomía controlada

| Puede hacer sin preguntar | Debe preguntar antes | No debe hacer |
|---|---|---|
| Leer todo el repositorio | Cambiar un contrato público | Borrar archivos |
| Editar archivos listados en la tarea | Tocar archivos fuera de la tarea | Implementar fuera de la fase actual |
| Crear documentos de POC y tareas | Crear un módulo nuevo | Marcar algo como Approved |
| Proponer ADR (estado Proposed) | Renombrar objetos/variables/funciones | Reescribir documentos sin leerlos |
| Commits en la rama de la tarea | Fusionar en `main`, crear etiquetas | Cambiar `main` directamente con `push --force` |

## 6. Gestión de incertidumbre

- Si algo no se puede verificar: decirlo, marcarlo [HIPÓTESIS] y proponer cómo comprobarlo.
- Si dos documentos se contradicen: el ADR más reciente aprobado manda; si no hay, parar y preguntar.
- Si la documentación y el proyecto real no coinciden: el proyecto real es el hecho; actualizar la documentación (o preguntar si el cambio parece un error).

## 7. Informe final de cada sesión

1. Qué se inspeccionó. 2. Qué se cambió (archivos). 3. Qué se verificó y cómo. 4. Qué falta probar en GDevelop. 5. Supuestos y datos no verificados. 6. Documentos actualizados.

## Relacionado

- [Metodología](metodologia.md) · [Validación](validacion.md)
