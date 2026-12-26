# POC-01: hoja de resultados

Se rellena durante la ejecución de la [guía](POC-01-guia-ejecucion.md) y se devuelve para su análisis. Estado por fila: `PASS`, `FAIL`, `INCONCLUSIVE` o `NOT TESTED` ([guía § 8](POC-01-guia-ejecucion.md#8-cómo-clasificar-un-resultado)). **Observado**: copia literal de lo que ves. **Evidencia**: nombre del archivo de `C:\Temp\POC01_Evidence`. Ninguna fila queda en blanco: lo no ejecutado es `NOT TESTED` con el motivo en Observado.

## 0. Entorno

| Dato | Valor |
|---|---|
| Fecha y hora de inicio / fin | |
| V0 versión exacta de GDevelop y si es escritorio o web | |
| Windows (versión) | |
| CPU / RAM | |
| Modo de energía y conectado a corriente | |
| Otras aplicaciones abiertas durante E8 | |
| Fase ejecutada (A / A+B) | |
| ¿Se tocó `Tycoon Framework.json` o el proyecto principal? (debe ser No) | |

## 1. Verificaciones de la versión 5.6.289

| ID | Pregunta | Observado (nombre real de menú o comportamiento) |
|---|---|---|
| V1 | Versión exacta | |
| V2 | Menús: crear extensión / añadir función / tipos de función / exportar / importar | |
| V3 | Sintaxis `Ext::Func()`; formas de `GlobalVariable`, `Variable`, `NewLine()` | |
| V4 | ¿Se ven acciones de otras extensiones dentro de una función? | |
| V5 | Existe Repeat con expresión; existe Key just pressed | |
| V6 | Parámetro `Variable` en acciones; `Scene variable` obsoleto | |
| V7 | Dónde se crean variables globales y de escena de extensión; ¿arrays? | |
| V8 | ¿Variables de extensión visibles en el depurador? | |
| V9 | ¿Copiar y pegar funciones entre extensiones? | |
| V10 | Qué ocurre al eliminar una extensión usada | |
| V11 | ¿Eventos JS en funciones de extensión con `gdjs` accesible? | |
| V12 | Acciones/expresiones JSON ↔ variable: nombres exactos | |
| V13 | Creación de funciones de ciclo de vida; acciones de retorno booleano y número | |

## 2. Resultados por escenario

### Paso 1: arnés JS

| ID | Resultado | Observado | Evidencia |
|---|---|---|---|
| H1 Tabla del arnés con `LastSeries` = 1 | | | |

### E2: orden de callbacks

| ID | Resultado | Orden observado (copiar `OrderLog`) | Evidencia |
|---|---|---|---|
| E2-1 ejecución 1 | | | |
| E2-2 ejecución 2 | | | |
| E2-3 ejecución 3 | | | |
| E2-4 con `LcA2` añadida: posición | | | |

¿El orden fue idéntico en las 3 ejecuciones? Sí / No. ¿Se parece al de creación (C, A, B), al alfabético (A, B, C) u otro?: ______

### E6a: el callback no se puede impedir

| ID | Resultado | Observado (`PreFired/PreLogic` antes y después) | Evidencia |
|---|---|---|---|
| E6a-1 `PreFired` sigue creciendo con A pulsado | | | |
| E6a-2 `PreLogic` se detiene y se reanuda con Z | | | |
| E6a-3 con el evento de lógica deshabilitado | | | |
| E6a-4 función renombrada (`onScenePreEventsX`) | | | |

### E3: persistencia entre escenas

Anota los valores observados `K1 K2 K3 K4 K5`.

| ID | Resultado | K1 | K2 | K3 | K4 | K5 | Evidencia |
|---|---|---|---|---|---|---|---|
| E3-01 | | | | | | | |
| E3-02 | | | | | | | |
| E3-03 | | | | | | | |
| E3-04 | | | | | | | |
| E3-05 | | | | | | | |
| E3-06 | | | | | | | |
| E3-07 | | | | | | | |
| E3-08 | | | | | | | |
| E3-09 | | | | | | | |
| E3-10 | | | | | | | |

### E4: acceso cruzado

| ID | Resultado | Observado | Evidencia |
|---|---|---|---|
| E4a variables de extensión desde la escena | | | |
| E4b leer variable global del proyecto desde una función (`RPG` y qué ofrece el editor) | | | |
| E4c-1 `Variable` por referencia: variable de escena `V5` tras 3 pulsaciones de I | | | |
| E4c-2 `Variable` por referencia: global del proyecto `V2` | | | |
| E4c-3 `Variable` por referencia: hijo de estructura `S5.child` | | | |
| E4d patrón `K2b = Probe_Next(K2b)` ×3 | | | |

### E5: retornos y serialización

| ID | Resultado | Observado | Evidencia |
|---|---|---|---|
| E5a tipos de retorno disponibles | | | |

| ID | Resultado | `LastMs` (3 medidas) | `Len` | Error en consola | Evidencia |
|---|---|---|---|---|---|
| E5b fill 100 | | | | | |
| E5b export 100 | | | | | |
| E5b import 100 | | | | | |
| E5c fill 1000 | | | | | |
| E5c export 1000 | | | | | |
| E5c import 1000 | | | | | |

| ID | Resultado | `ItemAt(0)` / `(99)` / `(999)` | Evidencia |
|---|---|---|---|
| E5d | | | |

### E1 y E6b: llamadas, dependencia y guard (secuencia M)

Por cada paso, anota `val, ticks, last` de Alpha / Beta / Gamma.

| Paso | Resultado | Alpha | Beta | Gamma | Evidencia |
|---|---|---|---|---|---|
| M1 (E1a) | | | | | |
| M2 | | | | | |
| M3 | | | | | |
| M0 | | | | | |
| M4 (E1b) | | | | | |
| M5 | | | | | |
| M6 | | | | | |
| M7 | | | | | |
| M8 | | | | | |
| M9 | | | | | |
| M10 | | | | | |

| ID | Resultado | Observado | Evidencia |
|---|---|---|---|
| E1c eliminar `TF1_Alpha` (mensajes del editor y de la consola) | | | |
| E1d renombrar `Alpha_Add` | | | |

### E7: depuración y mantenimiento

| ID | Resultado | Observado | Evidencia |
|---|---|---|---|
| E7a variables visibles en el depurador (cuáles y cuáles no) | | | |
| E7b mensajes de error ante llamada inexistente o parámetro faltante | | | |
| E7c búsqueda de usos de `Alpha_Add` | | | |

### E9: integración

| ID | Resultado | Observado | Evidencia |
|---|---|---|---|
| E9a importar `TF1_Beta` sin `TF1_Alpha` | | | |
| E9b reimportar `TF1_Alpha` modificada | | | |
| E9c-A archivos, pasos y minutos (B1) | | | |

### Fase B

| ID | Resultado | Primera fila que difiere de B1 (si la hay) | Evidencia |
|---|---|---|---|
| E1a-B2 / E6b-B2 | | | |
| E1a-B3 / E6b-B3 | | | |
| E9c-B2 archivos y pasos | | | |
| E9c-B3 archivos y pasos | | | |

## 3. E8: rendimiento

Copia la tabla de cada ejecución (o la captura). Para cada serie anota `mean_ms`, `p95_ms`, `max_ms` y `d_mean_vs_ref_ms`.

| Serie | Ejec. | mean_ms | p95_ms | max_ms | d_mean_vs_ref_ms | Variación de la media entre ejecuciones (%) |
|---|---|---|---|---|---|---|
| 0 EMPTY | 1 | | | | — | |
| 0 EMPTY | 2 | | | | — | |
| 0 EMPTY | 3 | | | | — | |
| 1 SCENE_LOOP | 1 | | | | | |
| 1 SCENE_LOOP | 2 | | | | | |
| 1 SCENE_LOOP | 3 | | | | | |
| 2 SCENE_TO_ALPHA | 1 | | | | | |
| 2 SCENE_TO_ALPHA | 2 | | | | | |
| 2 SCENE_TO_ALPHA | 3 | | | | | |
| 3 EXT_BASE | 1 | | | | | |
| 3 EXT_BASE | 2 | | | | | |
| 3 EXT_BASE | 3 | | | | | |
| 4 EXT_SELF | 1 | | | | | |
| 4 EXT_SELF | 2 | | | | | |
| 4 EXT_SELF | 3 | | | | | |
| 5 P1_B_X_A | 1 | | | | | |
| 5 P1_B_X_A | 2 | | | | | |
| 5 P1_B_X_A | 3 | | | | | |
| 6 P1_G_X_B | 1 | | | | | |
| 6 P1_G_X_B | 2 | | | | | |
| 6 P1_G_X_B | 3 | | | | | |
| 7 P2_B_X_A | 1 | | | | | |
| 7 P2_B_X_A | 2 | | | | | |
| 7 P2_B_X_A | 3 | | | | | |
| 8 P2_G_X_B | 1 | | | | | |
| 8 P2_G_X_B | 2 | | | | | |
| 8 P2_G_X_B | 3 | | | | | |
| 9 P3_B_X_A | 1 | | | | | |
| 9 P3_B_X_A | 2 | | | | | |
| 9 P3_B_X_A | 3 | | | | | |
| 10 P3_G_X_B | 1 | | | | | |
| 10 P3_G_X_B | 2 | | | | | |
| 10 P3_G_X_B | 3 | | | | | |

¿Alguna serie con diferencia de media superior al 20 % entre ejecuciones? Cuáles: ______ (marcar INCONCLUSIVE)

## 4. Incidencias y comentarios

| # | Paso o ID | Qué pasó (literal) | ¿Bloquea pruebas siguientes? | Evidencia |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

Observaciones libres (qué fue difícil, qué te sorprendió, tiempo real por fase): ______
