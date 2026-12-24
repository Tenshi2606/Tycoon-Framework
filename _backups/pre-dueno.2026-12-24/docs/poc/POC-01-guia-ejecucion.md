# POC-01: guía de ejecución manual (Windows, GDevelop 5.6.289)

| Campo | Valor |
|---|---|
| Estado | **Lista para ejecutar. No ejecutada.** |
| Diseño y criterios | [POC-01-modularidad.md](POC-01-modularidad.md) (no se repiten aquí) |
| Se devuelve | [Hoja de resultados](POC-01-hoja-de-resultados.md) completada + carpeta de evidencias |
| Tiempo estimado (sin medir) | Fase A: 2 a 3 h · Fase B: 1 a 1,5 h |

Etiquetas de los resultados esperados: **[DOC-289]** = leído en el código del tag `v5.6.289` (no ejecutado); **[HIP]** = hipótesis, se desconoce. Un esperado [DOC-289] que no se cumpla es un hallazgo importante: anótalo tal cual.

## 0. Reglas

- Todo se hace en un **proyecto desechable**. No abras, guardes ni modifiques `Tycoon Framework.json` ni nada de la carpeta del proyecto principal.
- Identificadores exactos en inglés como aparecen aquí. Si la interfaz impide un nombre, cámbialo y anótalo en la hoja (observaciones).
- No improvises variantes. Si algo no se puede hacer como se indica, **para, anota el resultado como INCONCLUSIVE o FAIL con captura y sigue** con la siguiente prueba independiente (§ 8).
- No hay que escribir JavaScript propio: los fragmentos están en el [Anexo A](#anexo-a-fragmentos-javascript) y se copian tal cual. Solo existen en este proyecto desechable.
- Las etiquetas de la interfaz (menús, botones) pueden diferir de las que cito. Cuando difieran, **anota el nombre real**; eso es dato de 5.6.289 (§ 9).

## 1. Preparación (Paso 0)

1. Crea la carpeta `C:\Temp\POC01_Modularity` (el proyecto) y `C:\Temp\POC01_Evidence` (capturas). Fuera de OneDrive y fuera de la carpeta Tycoon.
2. Abre GDevelop de escritorio. **Ayuda → Acerca de** (o equivalente): anota la versión exacta y si es escritorio o web (V0 de la hoja). Si no es 5.6.289, anótalo y consulta antes de seguir.
3. Anota: Windows, CPU, RAM, modo de energía. Para E8: conectado a corriente, modo de energía "Mejor rendimiento", cierra navegadores y otras aplicaciones pesadas.
4. Crea un proyecto nuevo vacío en `C:\Temp\POC01_Modularity` (nombre `POC01_Modularity`). Resolución 1280×720. Guárdalo.

## 2. Notación

- `Ext::Func` es la sintaxis esperada para llamar a una función de extensión en una expresión (p. ej. `TF1_Alpha::Alpha_Value()`). Solo está confirmada para otra extensión oficial; **anota la forma exacta que ofrece el autocompletado** (V3).
- Variables de extensión: se crean en la pestaña de variables del editor de extensión ("Extension global variables" y "Extension scene variables"). Dentro de los eventos de la propia extensión se usan por su nombre.
- "Evento" = evento estándar de GDevelop. "JS" = evento JavaScript del Anexo A.
- Evita el evento "Else"; todos los eventos con guard son mutuamente excluyentes por condiciones.

## 3. Estructura exacta

### 3.1 Extensiones

| Extensión | Fase | Contenido |
|---|---|---|
| `TF1_Alpha`, `TF1_Beta`, `TF1_Gamma` | A | Una por módulo (unidad B1) |
| `TFProbe` | A | Contadores y funciones de prueba |
| `LcC`, `LcA`, `LcB` | A | **Créalas en este orden** (C, A, B). `LcA2` se crea más tarde (E2-4) |
| `TF2_Upper` | B | Beta y Gamma juntos (con `TF1_Alpha` forma B2) |
| `TF3_All` | B | Alpha, Beta y Gamma (B3) |

### 3.2 Módulo Alpha (en `TF1_Alpha`)

Variables globales de extensión: `AlphaActive` (número, valor inicial **1**), `AlphaValue` (0), `AlphaTicks` (0), `AlphaLast` (texto, vacío), `AlphaSink` (0).

| Función | Tipo | Parámetros | Eventos |
|---|---|---|---|
| `Alpha_SetActive` | Acción | `Flag` (número) | `AlphaActive` = `Flag` |
| `Alpha_IsActive` | Condición | — | Ev1: `AlphaActive` = 1 → devolver **verdadero**. Ev2: `AlphaActive` = 0 → devolver **falso** (acción de devolver booleano en funciones de condición; anota su nombre, V13) |
| `Alpha_Add` | Acción | `Amount` (número) | Ev1: `AlphaActive` = 0 → `AlphaLast` = `"ERR_MODULE_INACTIVE"`. Ev2: `AlphaActive` = 1 y `Amount` < 0 → `AlphaLast` = `"ERR_INVALID_ARGUMENT"`. Ev3: `AlphaActive` = 1 y `Amount` >= 0 → `AlphaValue` += `Amount`; `AlphaLast` = `"OK"` |
| `Alpha_Tick` | Acción | — | Ev1: `AlphaActive` = 1 → `AlphaTicks` += 1; `AlphaLast` = `"OK"`. Ev2: `AlphaActive` = 0 → `AlphaLast` = `"ERR_MODULE_INACTIVE"` |
| `Alpha_Value` | Expresión (número) | — | Devuelve `AlphaValue` (acción de devolver número en funciones de expresión; anota su nombre, V13) |
| `Alpha_Ticks` | Expresión (número) | — | Devuelve `AlphaTicks` |
| `Alpha_LastResultCode` | Expresión (texto) | — | Devuelve `AlphaLast` |
| `Alpha_BurstBase` | Acción | `Count` (número) | **Repeat** `Count` veces: `AlphaSink` += 1 |
| `Alpha_BurstSelf` | Acción | `Count` (número) | **Repeat** `Count` veces: acción `Alpha_Add` con `Amount` = 0 |

### 3.3 Módulo Beta (en `TF1_Beta`)

Variables: `BetaActive` (1), `BetaValue`, `BetaTicks`, `BetaLast` (texto), `BetaSink`. Las funciones `Beta_SetActive`, `Beta_IsActive`, `Beta_Add`, `Beta_Value`, `Beta_Ticks`, `Beta_LastResultCode` son **idénticas a Alpha** con prefijo `Beta` (copia las funciones de Alpha si el editor lo permite: V9). Distintas:

| Función | Eventos |
|---|---|
| `Beta_Tick` | Ev1: `BetaActive` = 0 → `BetaLast` = `"ERR_MODULE_INACTIVE"`. Ev2: `BetaActive` = 1 y **no** se cumple `TF1_Alpha::Alpha_IsActive` → `BetaLast` = `"ERR_DEPENDENCY_INACTIVE"`. Ev3: `BetaActive` = 1 y se cumple `TF1_Alpha::Alpha_IsActive` → acción `TF1_Alpha::Alpha_Add` (`Amount` = 1); `BetaTicks` += 1; `BetaLast` = `TF1_Alpha::Alpha_LastResultCode()` |
| `Beta_BurstCrossAlpha(Count)` | **Repeat** `Count`: acción `TF1_Alpha::Alpha_Add` (`Amount` = 0) |

### 3.4 Módulo Gamma (en `TF1_Gamma`)

Igual que Beta con prefijo `Gamma`, variables `GammaActive` (1), `GammaValue`, `GammaTicks`, `GammaLast`, `GammaSink`; dependencia **Beta**:

- `Gamma_Tick`: como `Beta_Tick` pero comprobando `TF1_Beta::Beta_IsActive`, llamando a `TF1_Beta::Beta_Add(1)` y copiando `TF1_Beta::Beta_LastResultCode()`.
- `Gamma_BurstCrossBeta(Count)`: **Repeat** `Count`: `TF1_Beta::Beta_Add(0)`.

### 3.5 `TFProbe`

Variables globales de extensión: `ExtGlobalCounter` (0), `FillCursor` (0), `Items` (**array**). Variable de escena de extensión: `ExtSceneCounter` (0).

| Función | Tipo | Parámetros | Eventos |
|---|---|---|---|
| `Probe_IncExtGlobal` | Acción | — | `ExtGlobalCounter` += 1 |
| `Probe_IncExtScene` | Acción | — | `ExtSceneCounter` += 1 |
| `Probe_ExtGlobal` | Expresión (número) | — | Devuelve `ExtGlobalCounter` |
| `Probe_ExtScene` | Expresión (número) | — | Devuelve `ExtSceneCounter` |
| `Probe_IncVar` | Acción | `Target` (tipo **Variable**) | Suma 1 a la variable `Target` (acción de cambiar variable numérica usando el nombre `Target`) |
| `Probe_Next` | Expresión (número) | `Value` (número) | Devuelve `Value` + 1 |
| `Probe_FillItems` | Acción | `Count` (número) | Vaciar `Items`; `FillCursor` = 0; **Repeat** `Count`: `FillCursor` += 1 y añadir `FillCursor` al final del array `Items` |
| `Probe_ExportItems` | Expresión (texto) | — | Devuelve `ToJSON(Items)` |
| `Probe_ImportItems` | Acción | `Json` (texto) | Vaciar `Items`; convertir el texto `Json` en estructura de variable sobre `Items` (acción "convertir JSON a variable"; anota su nombre real) |
| `Probe_ItemCount` | Expresión (número) | — | Devuelve el número de elementos de `Items` (`VariableChildCount(Items)`; si el editor no lo acepta, anótalo) |
| `Probe_ItemAt` | Expresión (número) | `Index` (número) | Devuelve `Items[Index]` |
| `Probe_ReadProjectGlobal` | Expresión (número) | — | **Intento**: devolver el valor de la variable global del proyecto `K1` (E4b). Anota qué ofrece el editor |

### 3.6 Extensiones de ciclo de vida

Para cada `X` en `LcA`, `LcB`, `LcC` (y luego `LcA2`, con `LcA2` en lugar de `LcA` en nombres y claves):

Variables globales de extensión: `XActive` (1), `XPreFired` (0), `XPreLogic` (0).

| Función | Tipo | Eventos |
|---|---|---|
| `onFirstSceneLoaded` | Acción (nombre **exacto**) | JS-Lc con clave `"X:FirstSceneLoaded"` |
| `onSceneLoaded` | Acción (nombre exacto) | JS-Lc con clave `"X:SceneLoaded"` |
| `onScenePreEvents` | Acción (nombre exacto) | JS-Lc con clave `"X:PreEvents"` (arriba, sin condiciones); debajo: evento `XPreFired` += 1; evento con condición `XActive` = 1 → `XPreLogic` += 1 |
| `X_SetActive` | Acción, `Flag` (número) | `XActive` = `Flag` |
| `X_Counts` | Expresión (texto) | Devuelve `ToString(XPreFired) + "/" + ToString(XPreLogic)` |

### 3.7 Escenas

| Escena | Contenido |
|---|---|
| `SceneA`, `SceneB` | E2, E3, E4, E5, E6a |
| `Modules` | E1, E6b (B1) |
| `ModulesB2`, `ModulesB3` | Fase B: copia de `Modules` con llamadas a `TF2_Upper` / `TF3_All` |
| `Bench` | E8 |

Cada escena tiene un objeto de texto `Out` (tamaño 14, con ajuste de línea y ancho 1200) en la capa base, y un evento por frame que fija su texto según la escena (§ 4). Escena inicial del proyecto: `SceneA`.

## 4. Construcción de la Fase A

Marca cada paso al hacerlo. Si un paso falla, anótalo (hoja, observaciones) y consulta § 8 antes de seguir.

**4.1 Variables del proyecto (globales):** `K1`, `K2` (números, 0), `V2` (número, 0), `K2b` (número, 0).

**4.2 `TF1_Alpha`.** Menú de proyecto → extensiones → crear una nueva extensión (anota el nombre real del menú). Nombre `TF1_Alpha`. Crea variables y funciones de § 3.2. Anota: el nombre de cada tipo de función disponible, si "Expression and condition" aparece, y los nombres exactos de las acciones usadas para variables de extensión.

**4.3 `TF1_Beta`, `TF1_Gamma`.** Intenta copiar y pegar funciones desde Alpha; si no se puede, créalas a mano. Después reemplaza las llamadas a Alpha por `TF1_Alpha::` según § 3.3 y § 3.4. **Anota lo que muestra el editor al seleccionar acciones de otra extensión** (V4).

**4.4 `TFProbe` y `LcC`, `LcA`, `LcB`.** Según § 3.5 y § 3.6, en ese orden. En las `Lc*`, los eventos JS son los de [Anexo A.4](#a4-lc-registro-del-ciclo-de-vida).

**4.5 Escena `SceneA`** (E2, E3, E4, E5, E6a). Objeto de texto `Out`. Variables de escena: `K5` (0), `OrderLog` (texto), `Armed` (0), `Op` (0), `LastMs` (0), `ExportedJson` (texto), `LastLen` (0), `V5` (0), `S5` (estructura con hijo `child` = 0; créala en el editor de variables de escena y añade el hijo `child` como número), `RPG` (0).

Eventos, en este orden (sin Else; teclas con "Key just pressed"):

| # | Condición | Acciones |
|---|---|---|
| 1 | Tecla **Space** | `K1` (global) += 1; `TFProbe::Probe_IncVar` con `Target` = `K2`; `TFProbe::Probe_IncExtGlobal`; `TFProbe::Probe_IncExtScene`; `K5` += 1 |
| 2 | Tecla **Q** | Cambiar a escena `SceneB` (reemplazar) |
| 3 | Tecla **W** | Cambiar a escena `SceneA` (reemplazar) |
| 4 | Tecla **E** | Cambiar a la misma escena `SceneA` (reiniciar) |
| 5 | Tecla **P** | Añadir `SceneB` encima (pausar `SceneA`, "push") |
| 6 | Tecla **O** | Quitar la escena actual (volver a la anterior, "pop") |
| 7 | Tecla **A** | `LcA::LcA_SetActive(0)`, `LcB::LcB_SetActive(0)`, `LcC::LcC_SetActive(0)` |
| 8 | Tecla **Z** | Los tres con `Flag` = 1 |
| 9 | Tecla **F** | `Armed` = 1; `Op` = 1 |
| 10 | Tecla **G** | `Armed` = 1; `Op` = 2 |
| 11 | Tecla **H** | `Armed` = 1; `Op` = 3 |
| 12 | Tecla **J** | `Armed` = 1; `Op` = 4 |
| 13 | **JS-mark** (A.5, sin condición) | — |
| 14 | `Armed` = 1 y `Op` = 1 | `TFProbe::Probe_FillItems(100)` |
| 15 | `Armed` = 1 y `Op` = 2 | `TFProbe::Probe_FillItems(1000)` |
| 16 | `Armed` = 1 y `Op` = 3 | `ExportedJson` = `TFProbe::Probe_ExportItems()` |
| 17 | `Armed` = 1 y `Op` = 4 | `TFProbe::Probe_ImportItems(ExportedJson)` |
| 18 | **JS-lap** (A.5, sin condición) | — |
| 19 | `Op` > 0 y `Armed` = 0 | `LastLen` = longitud del texto `ExportedJson` (`StrLength`); `Op` = 0 |
| 20 | **JS-D** (A.6, sin condición) | — |
| 21 | Tecla **I** | Solo tres acciones `TFProbe::Probe_IncVar` con `Target` = `V5` (variable de escena), `V2` (global del proyecto) y `S5.child` (hijo de estructura). Sin incrementos directos (E4c) |
| 22 | Tecla **N** | `K2b` (global) = `TFProbe::Probe_Next(GlobalVariable(K2b))` (E4d) |
| 23 | Tecla **B** | `RPG` = `TFProbe::Probe_ReadProjectGlobal()` (E4b) |
| 24 | (sin condición) | Texto de `Out` = ver abajo |

Texto de `Out` en `SceneA` (ajusta las formas de variable a las que ofrezca el editor, V3):

```
"A K1=" + ToString(GlobalVariable(K1)) + " K2=" + ToString(GlobalVariable(K2)) + " K3=" + ToString(TFProbe::Probe_ExtGlobal()) + " K4=" + ToString(TFProbe::Probe_ExtScene()) + " K5=" + ToString(Variable(K5)) + NewLine() + "Lc " + LcA::LcA_Counts() + " | " + LcB::LcB_Counts() + " | " + LcC::LcC_Counts() + NewLine() + "Items=" + ToString(TFProbe::Probe_ItemCount()) + " LastMs=" + ToString(Variable(LastMs)) + " Len=" + ToString(Variable(LastLen)) + NewLine() + "K2b=" + ToString(GlobalVariable(K2b)) + " V5=" + ToString(Variable(V5)) + " V2=" + ToString(GlobalVariable(V2)) + " S5.child=" + ToString(Variable(S5.child)) + " RPG=" + ToString(Variable(RPG)) + NewLine() + Variable(OrderLog)
```

Si no existe `NewLine()` usa `"\n"`; anota cuál (V3).

**4.6 Escena `SceneB`.** Variables de escena: `K5` (0). Eventos 1 (Space, igual que en `SceneA`), 2 con tecla Q → `SceneA` (reemplazar), 6 con tecla O → quitar la escena actual, y un evento final con el texto de `Out` = `"B K1=…"` con la primera línea del texto de `SceneA` (cambia `"A "` por `"B "`).

**4.7 Escena `Modules`.** Texto `Out` y eventos (Key just pressed):

| Tecla | Acciones |
|---|---|
| **Q** | `TF1_Alpha::Alpha_Tick`; luego `TF1_Beta::Beta_Tick`; luego `TF1_Gamma::Gamma_Tick` (en ese orden, mismo evento) |
| **W** | `TF1_Alpha::Alpha_Add(5)` |
| **E** | `TF1_Beta::Beta_Add(1)` |
| **T** | `TF1_Beta::Beta_Tick` (solo Beta) |
| **R** | `TF1_Alpha::Alpha_Add(-1)` |
| **A** / **Z** | `TF1_Alpha::Alpha_SetActive` con 0 / 1 |
| **S** / **X** | `TF1_Beta::Beta_SetActive` con 0 / 1 |
| **D** / **C** | `TF1_Gamma::Gamma_SetActive` con 0 / 1 |

Texto: tres líneas, por ejemplo `"Alpha val=" + ToString(TF1_Alpha::Alpha_Value()) + " t=" + ToString(TF1_Alpha::Alpha_Ticks()) + " " + TF1_Alpha::Alpha_LastResultCode()`, y análogas para Beta y Gamma.

**4.8 Escena `Bench` y arnés de medición.** Variables de escena: `SeriesIndex` (0), `FrameInSeries` (0), `Done` (0), `LastSeries` (**6** en Fase A), `Sink` (0), `Report` (texto). Texto `Out` con tamaño 12. Eventos **en este orden exacto**:

| # | Tipo | Condiciones | Acciones |
|---|---|---|---|
| 1 | JS-A (A.1) | ninguna | — |
| 2 | Evento | `SeriesIndex` = 0 y `Done` = 0 | `Sink` += 0 |
| 3 | Evento | `SeriesIndex` = 1 y `Done` = 0 | — · Subevento **Repeat** 1000: `Sink` += 1 |
| 4 | Evento | `SeriesIndex` = 2 y `Done` = 0 | — · Subevento **Repeat** 1000: `Sink` = `TF1_Alpha::Alpha_Value()` |
| 5 | Evento | `SeriesIndex` = 3 y `Done` = 0 | `TF1_Alpha::Alpha_BurstBase(1000)` |
| 6 | Evento | `SeriesIndex` = 4 y `Done` = 0 | `TF1_Alpha::Alpha_BurstSelf(1000)` |
| 7 | Evento | `SeriesIndex` = 5 y `Done` = 0 | `TF1_Beta::Beta_BurstCrossAlpha(1000)` |
| 8 | Evento | `SeriesIndex` = 6 y `Done` = 0 | `TF1_Gamma::Gamma_BurstCrossBeta(1000)` |
| 9 | JS-B (A.2) | ninguna | — |
| 10 | Evento | `Done` = 0 | `FrameInSeries` += 1 |
| 11 | Evento | `FrameInSeries` >= 660 | `SeriesIndex` += 1; `FrameInSeries` = 0 |
| 12 | Evento | `SeriesIndex` > `LastSeries` | `Done` = 1 |
| 13 | JS-C (A.3) | ninguna | — |
| 14 | Evento | `Done` = 1 | Texto de `Out` = `Variable(Report)` |
| 15 | Evento | `Done` = 0 | Texto de `Out` = `"Midiendo serie " + ToString(Variable(SeriesIndex)) + " frame " + ToString(Variable(FrameInSeries))` |

Las series 7 a 10 (Fase B) se añaden en § 5.

Los eventos JS deben estar al **nivel superior y sin condiciones** (un evento JS no admite subeventos ni condiciones propias).

## 5. Construcción de la Fase B (después de ejecutar la Fase A)

1. **`TF2_Upper`**: crea una extensión con los módulos Beta y Gamma (copia las funciones y variables desde `TF1_Beta` y `TF1_Gamma`; si no se puede, a mano). Cambios: en Beta, las llamadas a Alpha siguen siendo `TF1_Alpha::…`; en Gamma, las llamadas a Beta pasan a ser **internas** (`Beta_Add`, `Beta_IsActive`, `Beta_LastResultCode`).
2. **`TF3_All`**: una extensión con los tres módulos. Todas las llamadas son internas.
3. **Escenas `ModulesB2` y `ModulesB3`**: copia `Modules` y cambia las llamadas: B2 → `TF1_Alpha::` para Alpha y `TF2_Upper::` para Beta y Gamma; B3 → `TF3_All::` para los tres.
4. **Bench**: pon `LastSeries` = **10** y añade, **tras el evento 8 y antes de JS-B**:

| Serie | Evento (`SeriesIndex` = n y `Done` = 0) | Acción |
|---|---|---|
| 7 | P2_B_X_A | `TF2_Upper::Beta_BurstCrossAlpha(1000)` |
| 8 | P2_G_X_B | `TF2_Upper::Gamma_BurstCrossBeta(1000)` |
| 9 | P3_B_X_A | `TF3_All::Beta_BurstCrossAlpha(1000)` |
| 10 | P3_G_X_B | `TF3_All::Gamma_BurstCrossBeta(1000)` |

## 6. Orden de ejecución y resultados esperados

Ejecuta en este orden (no cambies el orden: las pruebas posteriores dependen de que las anteriores hayan validado el arnés). Usa **Vista previa** de escritorio. Captura pantalla en cada fila marcada 📷 (§ 7).

### Dependencias entre pruebas e impacto de un fallo

Reinicia la vista previa **antes de cada paso** (el estado de las variables globales persiste mientras dure la sesión de vista previa).

| Si falla… | Quedan afectadas | Pueden continuar |
|---|---|---|
| Paso 1 (arnés JS) | E2 (registro), E5 (tiempos `LastMs`), E8 | E3, E4, E6a (solo contadores), E1/E6b, E7, E9 |
| Creación de `TFProbe` | E3, E4, E5 | E2, E6a, E1/E6b, E7, E8 |
| Creación de `LcA/B/C` (p. ej. nombre de callback no admitido) | E2, E6a | Todo lo demás |
| Llamada entre extensiones (E1a/M1 FAIL) | M2 a M10, E6b, E8 series 5 a 10, Fase B | E2 a E7, E9; para estado y desactivación **dentro de una extensión** ejecuta solo Alpha (A, Z, W, R, Q) |
| Parámetro `Variable` (E4c FAIL) | E3-02 (K2) | El resto de E3 y de E4 |
| Fase A incompleta | Fase B (reutiliza `TF1_Alpha` y `Modules`) | — |
| E1c, E1d, E9 | Solo ellos (trabajan sobre copias) | Todo lo demás |

Orden de ejecución: Pasos 1 a 11, tal como aparecen. E3, E4 y E5 son independientes entre sí si el Paso 1 pasó.

### Paso 1. Prueba del arnés JS

Abre `Bench` con `LastSeries` = 1 temporalmente, ejecuta y espera ~30 s hasta que `Out` muestre una tabla. **Esperado:** filas `0 EMPTY`, `1 SCENE_LOOP` con valores numéricos. Si se bloquea o falla: consola de desarrollador de la vista previa; anota el error. Restituye `LastSeries` = 6 (Fase A). Si JS no funciona en este entorno, E2, E5 y E8 quedan INCONCLUSIVE y se sigue con las demás (ver tabla de dependencias). Anota también si el editor permite eventos JS (V11).

### Paso 2. E2: orden de callbacks (`SceneA`)

Ejecuta 3 veces (cierra la vista previa y vuelve a lanzarla). En cada ejecución captura `OrderLog` (parte inferior de `Out`). 📷

| ID | Esperado |
|---|---|
| E2-1, E2-2, E2-3 | Aparecen 5 líneas por extensión (15 en total) en orden de llamada: `…:FirstSceneLoaded#1`, `…:SceneLoaded#1`, `…:PreEvents#1…#3`. **[HIP]** el orden entre `LcA`, `LcB`, `LcC` es estable entre ejecuciones; puede ser el de creación (C, A, B), el alfabético (A, B, C) u otro. Anota cuál. |
| E2-4 | Crea `LcA2` (misma estructura, clave `LcA2:…`) y repite 1 vez: anota **dónde aparece** `LcA2` en el orden. Sirve para distinguir creación de alfabético. |

### Paso 3. E6a: el callback no se puede impedir

En `SceneA`, durante la ejecución: deja pasar unos segundos y observa `Lc A=… | B=… | C=…` (formato `PreFired/PreLogic`). Pulsa **A** (los tres inactivos), espera 3 s, pulsa **Z**. 📷 antes y después de A y de Z.

| ID | Esperado |
|---|---|
| E6a-1 | Con **A** pulsado, `PreFired` **sigue aumentando** en las tres. **[DOC-289]** (los callbacks no se pueden apagar: E-5) |
| E6a-2 | Con **A** pulsado, `PreLogic` **se detiene**; con **Z** se reanuda. **[DOC-289]** |
| E6a-3 | Intento adicional (cierra la vista previa, edita y relánzala): en el editor de `LcA`, desactiva el evento `PreLogic` += 1 (deshabilítalo) y repite. Anota qué contador cambia. **[HIP]** `PreFired` sigue creciendo |
| E6a-4 | Intento adicional (misma mecánica): renombra `onScenePreEvents` de `LcB` a `onScenePreEventsX`, ejecuta. **[HIP]** `PreFired` de `LcB` deja de crecer (la función ya no se registra por nombre). Vuelve a poner el nombre original. |

### Paso 4. E3: persistencia entre escenas (`SceneA`)

Sigue la secuencia exacta. En cada paso anota la línea `K1..K5` de `Out` (formato `scene K1 K2 K3 K4 K5`). 📷 por paso.

| ID | Acción | K1 | K2 | K3 | K4 | K5 | Etiqueta |
|---|---|---|---|---|---|---|---|
| E3-01 | Space ×3 en A | 3 | 3 | 3 | 3 | 3 | — |
| E3-02 | **Q** (a B) | 3 | 3 | 3 | **0** | **0** | K1 [DOC-289]; K2 [HIP] (depende de E4c); K3 [DOC-289]; K4 [DOC-289]; K5 [DOC-289] |
| E3-03 | Space ×2 en B | 5 | 5 | 5 | 2 | 2 | — |
| E3-04 | **Q** (a A) | 5 | 5 | 5 | **0** | **0** | Igual |
| E3-05 | Space ×1 en A | 6 | 6 | 6 | 1 | 1 | — |
| E3-06 | **E** (reiniciar A) | 6 | 6 | 6 | **0** | **0** | Igual |
| E3-07 | Space ×2 en A | 8 | 8 | 8 | 2 | 2 | — |
| E3-08 | **P** (push B) | 8 | 8 | 8 | **0** | **0** | K4 [DOC-289] se crea con la escena nueva |
| E3-09 | Space ×1 en B | 9 | 9 | 9 | 1 | 1 | — |
| E3-10 | **O** (pop, vuelve a A) | 9 | 9 | 9 | **2** | **2** | **[HIP]** la escena pausada conserva su K4; K5 es de la propia escena |

Si K2 se queda en 0 a pesar de pulsar Space, el parámetro `Variable` no modifica la variable del proyecto: anótalo como resultado de E3-02 y de E4c.

### Paso 5. E4: acceso cruzado (`SceneA`)

| ID | Acción | Esperado |
|---|---|---|
| E4a | En el editor de eventos de `SceneA`, abre el selector de variable de cualquier condición/acción: ¿aparecen `AlphaValue` o `ExtGlobalCounter`? Intenta escribir el nombre. | **[DOC-289]** no se pueden usar directamente (E-4); solo por expresiones de la extensión |
| E4b | Antes: en `Probe_ReadProjectGlobal`, intenta construir el retorno de `K1`. Si el editor no lo permite, deja la función devolviendo 0 y anota qué ofrece (¿lista las variables del proyecto?, ¿acciones obsoletas?). Después, en `SceneA`, pulsa **Space** 2 veces y luego **B**; mira `RPG`. | **[DOC-289]** (E-3) no puede leerlas: el editor no lo permite o `RPG` = 0. **FAIL** si `RPG` = 2 (contradice E-3) |
| E4c-1 | Reinicia la vista previa. Pulsa **I** 3 veces; mira `V5` (variable de escena pasada como `Target`). | **[HIP]** `V5` = 3. Si queda en 0, el parámetro `Variable` no modifica la variable de escena |
| E4c-2 | Mismas 3 pulsaciones: mira `V2` (global del proyecto pasada como `Target`). | **[HIP]** `V2` = 3 |
| E4c-3 | Mismas 3 pulsaciones: mira `S5.child` (hijo de estructura). | **[HIP]** `S5.child` = 3 |
| E4d | Pulsa **N** 3 veces: `K2b`. | **[HIP]** (aritmética simple; solo falla si la expresión no se puede escribir): `K2b` = 3 |

### Paso 6. E5: retornos y serialización (`SceneA`)

Cada operación: pulsa la tecla, espera a que cambie el texto y anota `LastMs` y `Len`. Repite cada una **3 veces** y anota los tres valores.

| ID | Acción | Esperado |
|---|---|---|
| E5a | En el editor de `TFProbe`, abre el selector de tipo de retorno de una función de expresión y anota las opciones. | **[DOC-289]** solo número, texto (y booleano); sin estructuras ni arrays (E-7) |
| E5b | **F** (fill 100), **H** (export), **J** (import) | Se exporta un texto JSON con 100 elementos; tras importar, `Items` = 100 **[HIP]** |
| E5c | **G** (fill 1000), **H**, **J** | Igual con 1000 **[HIP]**; anota `Len` y `LastMs` |
| E5d | Tras llenar 100 y 1000 elementos, `Probe_ItemAt(0)`, `ItemAt(99)`, `ItemAt(999)` (impresos con un evento temporal) | Devuelven 1, 100, 1000 **[HIP]** |

Orden obligatorio por ronda: **F** o **G** (llenar) → **H** (exportar) → **J** (importar). **J** usa el texto exportado por **H**; no pulses **J** sin **H** previo. Tras cada **J** comprueba `Items` en `Out`. Si no existe ninguna acción o expresión JSON (V12), E5b y E5c quedan **INCONCLUSIVE** y E5d sigue. Si importar da error en consola, anótalo literal.

### Paso 7. E1a, E1b y E6b: llamadas y guard (B1, escena `Modules`)

Ejecuta la **Secuencia M** una vez (reinicia la vista previa antes). Tras cada paso anota las tres líneas de `Out` (val / ticks / último código). 📷 por paso.

| Paso | Teclas | Alpha (val, ticks, last) | Beta | Gamma | Escenario |
|---|---|---|---|---|---|
| M0 | (inicio) | 0, 0, "" | 0, 0, "" | 0, 0, "" | — |
| M1 | Q | 1, 1, OK | 1, 1, OK | 0, 1, OK | **E1a** [HIP] (llamada entre extensiones) |
| M2 | S, Q | 1, 2, OK | 1, 1, ERR_MODULE_INACTIVE | 0, 1, ERR_DEPENDENCY_INACTIVE | E6b [DOC-289 para la lógica de eventos] |
| M3 | E | 1, 2, OK | 1, 1, ERR_MODULE_INACTIVE | 0, 1, ERR_DEPENDENCY_INACTIVE | E6b |
| M4 | X, A, T | 1, 2, OK | 1, 1, ERR_DEPENDENCY_INACTIVE | 0, 1, ERR_DEPENDENCY_INACTIVE | **E1b** (Beta con Alpha inactiva: no cambia nada) |
| M5 | Q | 1, 2, ERR_MODULE_INACTIVE | 2, 1, OK | 0, 2, OK | E6b; Gamma funciona con Alpha inactiva porque solo comprueba a Beta (no transitivo; diseño de prueba) |
| M6 | W | 1, 2, ERR_MODULE_INACTIVE | 2, 1, OK | 0, 2, OK | E6b |
| M7 | Z, R | 1, 2, ERR_INVALID_ARGUMENT | 2, 1, OK | 0, 2, OK | E6b |
| M8 | W | 6, 2, OK | 2, 1, OK | 0, 2, OK | E6b |
| M9 | D, Q | 7, 3, OK | 2, 2, OK | 0, 2, ERR_MODULE_INACTIVE | E6b |
| M10 | C, Q | 8, 4, OK | 3, 3, OK | 0, 3, OK | E6b (reactivar reanuda) |

Notas de lectura: en M2, M4 y M9 los ticks y valores del módulo inactivo **no cambian** (guard). Las dos columnas de resultado de E6b son (a) estado sin cambios y (b) código `ERR_*` correcto.

### Paso 8. E7: depuración y mantenimiento

Con la vista previa en marcha, abre el depurador de GDevelop (anota el nombre real del botón y si requiere una configuración).

| ID | Acción | Esperado |
|---|---|---|
| E7a | Con `SceneA` en ejecución, inspecciona variables globales del proyecto, de la escena, y busca las de extensión (`ExtGlobalCounter`, `AlphaValue`, `LcAPreFired`, `ExtSceneCounter`) | **[HIP]** E-11; anota cuáles aparecen y cómo |
| E7b | Provoca (en una copia de `Modules`) una llamada a una función inexistente y una con un parámetro faltante; anota el mensaje del editor y de la consola | Registro libre |
| E7c | En `TF1_Alpha`, busca dónde se usa `Alpha_Add` (clic derecho o menú de la función). ¿Encuentra las llamadas de `TF1_Beta` y de la escena? | **[HIP]** |

### Paso 9. E8 Fase A: rendimiento

Condiciones del § 1 (punto 3) cumplidas, la ventana de vista previa **visible y en primer plano** (si pierde el foco el navegador puede ralentizar el bucle). `LastSeries` = 6. Lanza la vista previa y **no toques nada** hasta que aparezca la tabla (~2 min con 11 series; ~1,5 min con 7). 📷 de la tabla. Repite **3 veces** (reinicia la vista previa cada vez). Copia la tabla al texto de la hoja; si `Out` se corta, copia de la consola.

Interpretación (columnas): `n` muestras, `mean_ms`, `p95_ms`, `max_ms` y `d_mean_vs_ref_ms`. Para series con 1000 llamadas, **`d_mean_vs_ref_ms` × 1000 = µs por llamada**. Series y referencia: 0 EMPTY (sin ref) · 1 SCENE_LOOP vs 0 · 2 SCENE_TO_ALPHA vs 1 · 3 EXT_BASE vs 0 · 4 EXT_SELF y 5 P1_B_X_A y 6 P1_G_X_B vs 3.

Ruido: si la media de una misma serie difiere más del **20 %** entre las 3 ejecuciones, marca esa serie INCONCLUSIVE (§ 8). La referencia de 1 ms es solo informativa.

### Paso 10. E1c, E1d y E9 (en copias)

**Haz primero "Guardar como…" a `C:\Temp\POC01_Modularity_E1c`** (copia del proyecto desechable; no toques la original).

| ID | Acción | Esperado |
|---|---|---|
| E1c | En la copia, elimina la extensión `TF1_Alpha`. Abre `TF1_Beta`: ¿hay errores visibles en los eventos que la usan? Abre `Modules` y lanza la vista previa, pulsa **Q**. Anota mensajes del editor y de la consola (literal) | **[HIP]** (E-8): el editor no avisa o marca error; la ejecución falla o ignora la llamada. Guarda captura. |
| E1d | En otra copia (`…_E1d`), renombra `Alpha_Add` a `Alpha_Plus` en `TF1_Alpha`. ¿Actualiza las llamadas de `TF1_Beta`? Ejecuta **Q** | **[HIP]** |
| E9a | Exporta `TF1_Beta` a archivo (clic derecho en la extensión → exportar; anota el nombre del menú y el nombre/extensión del archivo). Crea un proyecto vacío `C:\Temp\POC01_Empty` e **importa solo `TF1_Beta`**. Anota si avisa de dependencias, si lo abre, qué muestra al abrir `Beta_Tick` | **[HIP]** (E-8, E-10) |
| E9b | Modifica `TF1_Alpha` en el original (añade un comentario y una variable `AlphaExtra`), expórtala e impórtala sobre el proyecto vacío o sobre la copia: ¿pide confirmación?, ¿reemplaza, duplica o conserva variables? | **[HIP]** (E-10) |
| E9c-A | Recuento de B1: 3 archivos de extensión, pasos y minutos para pasar el conjunto a otro proyecto | Registro libre |

### Paso 11. Fase B

Construye § 5. Después:

| ID | Acción | Esperado |
|---|---|---|
| E1a-B2, E6b-B2 | Secuencia M en `ModulesB2` | Mismos valores que B1 (Beta→Alpha cruzada; Gamma→Beta interna) |
| E1a-B3, E6b-B3 | Secuencia M en `ModulesB3` | Mismos valores (todo interno) |
| E8-B | `LastSeries` = 10, 3 ejecuciones | Series 7 a 10 |
| E9c-B2, E9c-B3 | Archivos y pasos | B2 = 2 archivos; B3 = 1 |

Si los valores de la Secuencia M difieren entre B1, B2 y B3 es un FAIL relevante: anota la primera fila en la que difieren.

## 7. Registro de resultados y evidencias

- Rellena la [hoja](POC-01-hoja-de-resultados.md) **a medida que avanzas** (no al final). Para cada fila: `PASS`, `FAIL` o `INCONCLUSIVE` (§ 8), el valor observado (copiado literal) y el nombre del archivo de evidencia.
- Capturas: Win+Shift+S, guardadas en `C:\Temp\POC01_Evidence` con el nombre `<ID>_<paso>.png`, por ejemplo `E3-04_changeScene.png`.
- Copia literal de cualquier mensaje de error (con la ruta de la ventana donde apareció).
- Mensajes de consola: abre las herramientas de desarrollador de la vista previa si el entorno lo permite; si no, anota "no disponible".
- Al terminar: devuélveme la hoja rellena y, si puedes, la carpeta `POC01_Evidence`.

### Evidencias a recopilar

- Capturas por fila marcada 📷 (E2 ×3, E3 ×10, E6a, M0 a M10 en B1 y repetidas en B2 y B3, E7, tabla de E8 ×3 ejecuciones, E1c, E1d, E9).
- Texto de la tabla de E8 (copiado) de cada ejecución.
- Mensajes de error literales (editor y consola).
- Nombres reales de menús y acciones (V1 a V13).
- Opcional: los archivos de extensión exportados en E9 y el proyecto desechable.

## 8. Cómo clasificar un resultado

| Estado | Cuándo |
|---|---|
| **PASS** | Lo observado coincide con lo esperado, con evidencia |
| **FAIL** | Lo observado contradice lo esperado (incluido un [DOC-289] incumplido), o la acción no puede realizarse porque el editor no lo permite |
| **INCONCLUSIVE** | La prueba previa necesaria falló; la interfaz es distinta y no se pudo reproducir lo pedido; el resultado no es repetible o es ambiguo; o la variación entre ejecuciones de E8 supera el 20 % |
| **NOT TESTED** | No se ejecutó (por decisión o porque una prueba previa impidió seguir). Indica el motivo |

Una hipótesis [HIP] que resulta falsa no es un fallo de la prueba: se registra el comportamiento observado y el estado según lo esperado en la fila.

Reglas: un FAIL en una prueba **no detiene** las independientes (E3, E4, E5, E6a, E7). Detén la serie solo cuando no se puede continuar (crash del editor, proyecto corrupto). Un FAIL nunca se "corrige" cambiando la prueba: anota y avisa.

## 9. Qué verificar específicamente en 5.6.289

No des por supuesto lo que dice la documentación actual. Anota en la hoja (V1 a V13) la **realidad de tu versión**:

| ID | Verificar |
|---|---|
| V1 | Versión exacta del editor (Ayuda → Acerca de) y si coincide con 5.6.289 |
| V2 | Nombres reales de los menús: crear extensión, añadir función, tipos de función, exportar/importar extensión |
| V3 | Sintaxis `Ext::Func()` para llamar a otra extensión; formas reales de `GlobalVariable`, `Variable` y `NewLine()` |
| V4 | ¿Aparecen las acciones/condiciones de **otras** extensiones del proyecto dentro de los eventos de una función? |
| V5 | ¿Existe el evento **Repeat** con expresión (`Count`) dentro de una función? ¿Y "Key just pressed"? |
| V6 | ¿Existe el tipo de parámetro `Variable` (no obsoleto) en acciones? ¿Y el obsoleto `Scene variable`? |
| V7 | ¿Dónde se crean las "Extension global variables" y "Extension scene variables"? ¿Ofrece variables de tipo array? |
| V8 | ¿Se ven en el depurador las variables de extensión? (E7a) |
| V9 | ¿Se pueden **copiar y pegar** funciones entre extensiones? |
| V10 | Qué ocurre al **eliminar una extensión usada** por otra (E1c) |
| V11 | ¿Se pueden usar eventos JS en funciones de extensión? ¿Con `gdjs` accesible? |
| V12 | ¿Existe la acción/expresión para convertir variable ↔ JSON? Nombres exactos y si `ToJSON` acepta variables de extensión |
| V13 | Cómo se crean las funciones de ciclo de vida (¿menú específico o acción con el nombre exacto?) y nombres de las acciones para devolver booleano y número en funciones de condición y expresión |

## 10. Errores comunes y cuándo parar

- **Un nombre de función de ciclo de vida distinto** (mayúsculas o espacios): el motor no lo registra. Comprueba el nombre exacto.
- **JS no ejecuta o dice `gdjs is not defined`:** pega el fragmento en un evento JS **de escena** (Bench) o **de función** (Lc) según el anexo; no en un evento estándar.
- **La variable no existe en la extensión:** revisa que esté en la pestaña correcta (global de extensión vs de escena de extensión).
- **`Out` vacío:** el evento del texto no se ejecuta o la expresión falla; abre la consola.
- **Preview se cierra al cambiar de escena:** comprueba que la escena existe y se llama `SceneA`/`SceneB`.
- **Para y consulta** si: el editor falla repetidamente, el proyecto no abre tras guardar, o una parte de la prueba exigiría tocar el proyecto principal.

## 11. Condiciones para considerar POC-01 terminada

1. Hoja completa: toda fila con PASS, FAIL, INCONCLUSIVE o NOT TESTED (con motivo), sin filas vacías.
2. Fase A ejecutada completa; Fase B ejecutada o NOT TESTED con motivo.
3. E8 con 3 ejecuciones y variación calculada por serie.
4. Evidencia asociada a cada PASS y FAIL.
5. V1 a V13 contestadas.
6. Análisis posterior hecho según [POC-01-modularidad § 10](POC-01-modularidad.md#10-procedimiento-de-análisis-posterior) y recogido en `POC-01-informe.md`.

La POC se considera terminada aunque haya FAIL: lo que importa es la evidencia, no el aprobado. No lo está si hay pruebas centrales (E1a, E3, E6b, E8) INCONCLUSIVE sin repetir.

## Anexo A: fragmentos JavaScript

Cópialos tal cual en eventos **JavaScript** (menú de añadir evento). Solo existen en este proyecto desechable.

### A.1 JS-A (Bench, justo antes de los eventos medidos)

```js
// POC-01 harness A (throwaway project only; not framework code). Runs every frame, top level.
const poc = (gdjs._poc01 = gdjs._poc01 || { samples: [], t0: 0, reported: false });
poc.names = ["EMPTY", "SCENE_LOOP", "SCENE_TO_ALPHA", "EXT_BASE", "EXT_SELF", "P1_B_X_A", "P1_G_X_B", "P2_B_X_A", "P2_G_X_B", "P3_B_X_A", "P3_G_X_B"];
poc.refs = [-1, 0, 1, 0, 3, 3, 3, 3, 3, 3, 3];
poc.t0 = performance.now();
```

### A.2 JS-B (Bench, justo después de los eventos medidos)

```js
const poc = gdjs._poc01;
const vars = runtimeScene.getVariables();
const dt = performance.now() - poc.t0;
const idx = vars.get("SeriesIndex").getAsNumber();
const frame = vars.get("FrameInSeries").getAsNumber();
const last = vars.get("LastSeries").getAsNumber();
if (vars.get("Done").getAsNumber() === 0 && idx <= last && frame >= 60) {
  (poc.samples[idx] = poc.samples[idx] || []).push(dt);
}
```

### A.3 JS-C (Bench, informe, después del evento `Done` = 1)

```js
const poc = gdjs._poc01;
const vars = runtimeScene.getVariables();
if (vars.get("Done").getAsNumber() === 1 && !poc.reported) {
  poc.reported = true;
  const last = vars.get("LastSeries").getAsNumber();
  const st = (a) => { const s = a.slice().sort((x, y) => x - y); const n = s.length;
    return { n, mean: s.reduce((p, c) => p + c, 0) / n, p95: s[Math.min(n - 1, Math.ceil(0.95 * n) - 1)], max: s[n - 1] }; };
  const f = (x) => x.toFixed(3);
  const res = [];
  const lines = ["idx name n mean_ms p95_ms max_ms | d_mean_vs_ref_ms (for 1000 calls = microseconds per call)"];
  for (let i = 0; i <= last; i++) {
    const a = poc.samples[i];
    if (!a || a.length === 0) { lines.push(i + " " + poc.names[i] + " NO_SAMPLES"); continue; }
    res[i] = st(a);
    const r = poc.refs[i];
    const d = r >= 0 && res[r] ? res[i].mean - res[r].mean : NaN;
    lines.push(i + " " + poc.names[i] + " " + res[i].n + " " + f(res[i].mean) + " " + f(res[i].p95) + " " + f(res[i].max) + " | " + (isNaN(d) ? "-" : f(d)));
  }
  const text = lines.join("\n");
  vars.get("Report").setString(text);
  console.log(text);
}
```

### A.4 Lc: registro del ciclo de vida

En cada función de ciclo de vida de `LcA`, `LcB`, `LcC` (y `LcA2`), cambia `KEY` por la clave de § 3.6:

```js
const KEY = "LcA:PreEvents"; // change per function: "LcA:FirstSceneLoaded", "LcA:SceneLoaded", "LcA:PreEvents"
const poc = (gdjs._poc01 = gdjs._poc01 || { samples: [], t0: 0, reported: false });
poc.order = poc.order || [];
poc.cnt = poc.cnt || {};
poc.cnt[KEY] = (poc.cnt[KEY] || 0) + 1;
if (poc.cnt[KEY] <= 3) poc.order.push(KEY + "#" + poc.cnt[KEY]);
```

### A.5 E5: marcas de tiempo (`SceneA`, eventos 13 y 18)

JS-mark (evento 13):

```js
const poc = (gdjs._poc01 = gdjs._poc01 || { samples: [], t0: 0, reported: false });
poc.t0 = performance.now();
```

JS-lap (evento 18):

```js
const poc = gdjs._poc01;
const vars = runtimeScene.getVariables();
if (vars.get("Armed").getAsNumber() === 1) {
  vars.get("LastMs").setNumber(performance.now() - poc.t0);
  vars.get("Armed").setNumber(0);
}
```

### A.6 JS-D (`SceneA`, evento 20: mostrar el orden de ciclo de vida)

```js
const poc = gdjs._poc01;
runtimeScene.getVariables().get("OrderLog").setString(poc && poc.order ? poc.order.join("\n") : "");
```
