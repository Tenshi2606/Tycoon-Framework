# Metodología de desarrollo

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Propósito | Definir cómo se planifican, ejecutan, revisan y versionan las tareas. |
| Alcance | Todo trabajo futuro, humano o con Claude Code. |

## 1. Principios

1. **Incremental:** cada tarea deja el proyecto abriendo y funcionando en GDevelop.
2. **Documentación antes que código:** si una tarea cambia un contrato o una decisión, primero se actualiza el documento o se crea un ADR.
3. **Pequeño y verificable:** una tarea = un objetivo comprobable en una sesión.
4. **Sin sorpresas:** nada fuera del alcance declarado.

## 2. Ficha de tarea

Toda tarea usa [plantillas/tarea.md](../plantillas/tarea.md) con:
Objetivo concreto · Alcance permitido · Fuera de alcance · Archivos afectados · Dependencias (tareas, POC, ADR) · Criterios de aceptación · Pruebas necesarias · Riesgos.

Las tareas se guardan en `docs/tareas/` con nombre `T-NNN-titulo-corto.md` (la carpeta se crea con la primera tarea).

## 3. Política de alcance y refactors

| Situación | Qué hacer |
|---|---|
| Algo fuera del alcance parece roto | Anotarlo en la tarea (sección "Hallazgos"), **no** arreglarlo |
| Hace falta un cambio pequeño fuera del alcance para terminar | Parar y pedir confirmación, explicando por qué |
| Refactor que toca más de un módulo o un contrato público | Requiere ADR aprobado y tarea propia |
| Renombrar objetos, variables, eventos externos o funciones | Solo con búsqueda de todas las referencias y aprobación; preferiblemente en tarea propia |
| "Mejoras" de estilo, reordenar eventos, borrar eventos sin uso aparente | No, salvo que la tarea lo pida |

## 4. Git

**Requisitos previos (D-09, acción del usuario), en este orden:**
1. **Copia de seguridad** completa de la carpeta actual, fuera de OneDrive.
2. **Traslado** del proyecto fuera de la carpeta sincronizada por OneDrive (la wiki de GDevelop advierte de corrupción [DOC]).
3. **Git:** inicializar el repositorio con `.gitignore` (p. ej. carpetas de exportación/compilación) y hacer un commit de referencia con el proyecto todavía en un solo archivo.
4. **Conversión multiarchivo:** activar el guardado como varios archivos en una carpeta (propiedades del proyecto [DOC]), comprobar que abre igual y hacer commit.

**Versión de GDevelop (D-08), después de D-09:** verificar que el proyecto abre sin errores en la versión actual; actualizar a un parche concreto; abrir, guardar, commit; fijar esa versión en `CLAUDE.md`.

**Ramas**
- `main`: siempre abre en GDevelop y pasa la validación de su fase.
- `feat/T-NNN-descripcion`, `fix/T-NNN-descripcion`, `docs/descripcion`, `poc/POC-NN-descripcion`.
- Las ramas `poc/` pueden no fusionarse nunca: su resultado es un informe en `docs/poc/`.

**Commits**
- Un commit = un cambio coherente. Formato: `tipo(ámbito): resumen` en español o inglés, de forma consistente. Tipos: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `poc`.
  Ejemplo: `feat(economy): añadir Debit con ERR_INSUFFICIENT_FUNDS (T-012)`.
- No mezclar cambios del proyecto GDevelop con cambios de documentación no relacionados.
- Antes de commitear cambios del proyecto: abrirlo en GDevelop, guardar desde el editor y probar.

**Checkpoints**
- Etiqueta `checkpoint/faseN-descripcion` al cerrar cada fase o antes de un cambio arriesgado.
- Versionado del framework `MAJOR.MINOR.PATCH` desde la Fase 3 (`0.x` mientras no haya juego publicado).

## 5. Ciclo de una tarea

```
1. Leer CLAUDE.md, la ficha de tarea y los documentos enlazados
2. Comprobar dependencias (ADR aprobados, POC hechas)
3. Inspeccionar el estado real del proyecto
4. Proponer plan breve → confirmación si toca contratos o archivos no listados
5. Implementar el mínimo
6. Validación estática + lista de pruebas manuales en GDevelop
7. Actualizar documentos afectados (estado, contratos, ficha del módulo)
8. Commit en la rama de la tarea; informe final
```

## 6. Estados de los documentos y ADR

| Estado | Significado |
|---|---|
| Draft | En redacción; puede cambiar sin aviso |
| Proposed | Completo, pendiente de revisión o de pruebas |
| Approved | Aprobado por el usuario y, si dependía de pruebas, validado |
| Deprecated | Sustituido; enlazar al sustituto |

Solo el usuario pasa algo a **Approved**. Nada que dependa de una POC pendiente puede estar Approved.

## Relacionado

- [Validación](validacion.md) · [Roadmap](roadmap.md) · [Guía de Claude Code](guia-claude-code.md) · [ADR](../07-adr/README.md)
