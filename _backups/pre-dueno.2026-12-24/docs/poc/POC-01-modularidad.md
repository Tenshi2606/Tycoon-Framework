# POC-01: Modularidad en GDevelop

| Campo | Valor |
|---|---|
| Estado | **Planned** (diseño revisado; guía lista; **no ejecutada**) |
| Resultado | — (ninguna capacidad de este documento está [PROBADO]) |
| Versión de GDevelop | 5.6.289 (la que usa el proyecto). La ejecución debe registrar la versión exacta del editor |
| Plataforma | Windows, vista previa de escritorio. Exportación PC solo si el usuario la añade en E9 |
| Decisiones que informa | D-02, D-04 ([pendientes](../06-proceso/pendientes-y-riesgos.md)); [ADR-0003](../07-adr/ADR-0003-modulo-como-extension.md); R-03, R-14 a R-17 |
| Ejecución | [Guía](POC-01-guia-ejecucion.md) · [Hoja de resultados](POC-01-hoja-de-resultados.md) |

Revisiones: v1 (2026-12-11, diseño inicial) · v2 (2026-12-11, combinaciones reducidas, medición con media y p95, desactivación separada en dos pruebas, persistencia con cinco contadores, dependencias explícitas).

## 1. Pregunta

¿Cómo se materializan los módulos lógicos del framework en unidades físicas de GDevelop (D-02) y dónde se almacena su estado (D-04), sin perder encapsulación, orden determinista, posibilidad de desactivar la lógica de un módulo ni facilidad de integración? No se elige por preferencia: se compara con los criterios de § 6.

## 2. Diseño revisado

### 2.1 Por qué se sustituyen las cinco combinaciones originales

La v1 combinaba tres empaquetados (V1, V2, V3) con tres almacenamientos (S1, S2, S3) en cinco ejecuciones. Redundancias y huecos detectados:

| Problema de la v1 | Corrección |
|---|---|
| V1·S2 y V1·S3 repetían el código de los módulos para probar algo que solo depende del tipo de variable | El almacenamiento se prueba con una extensión mínima, `TFProbe`, con un contador de cada tipo y un testigo |
| V2·S1 y V3·S1 repetían las pruebas de almacenamiento en cada empaquetado | Las pruebas de almacenamiento (E3, E4, E5) se ejecutan **una vez**, en `TFProbe` |
| El orden de ciclo de vida no se podía aislar: los módulos no definían callbacks | Tres extensiones mínimas `LcA/LcB/LcC` solo para E2 y E6a |
| La desactivación mezclaba dos cosas distintas (callback y lógica) | E6a y E6b separadas (§ 5) |
| No había comprobación explícita de dependencia ausente | E1c y E9a (§ 3) |

### 2.2 Unidades de prueba y qué hipótesis comprueba cada una

| Unidad | Qué es | Hipótesis que comprueba |
|---|---|---|
| **B1** | 3 extensiones, una por módulo: `TF1_Alpha`, `TF1_Beta`, `TF1_Gamma` | H1 una función de una extensión puede llamar a otra (E-9); H2 cada módulo conserva sus variables aisladas; H3 coste de llamada entre extensiones; H4 qué ocurre al faltar una extensión |
| **B2** | 2 extensiones: `TF1_Alpha` (reutilizada) + `TF2_Upper` (Beta y Gamma juntos) | H5 llamadas internas dentro de un grupo y externas hacia otro; H6 módulos que comparten espacio de variables; H7 integración con menos archivos |
| **B3** | 1 extensión: `TF3_All` con los tres módulos | H8 todas las llamadas son internas; H9 coste de guards y del tamaño; H10 integración con un único archivo |
| **TFProbe** | 1 extensión sin lógica de módulo, con contadores y funciones de prueba | H11 vida del estado entre escenas por tipo de variable; H12 parámetros de tipo `Variable`; H13 límites de retorno y serialización; H14 visibilidad en el depurador |
| **LcA, LcB, LcC** | 3 extensiones mínimas con funciones de ciclo de vida | H15 orden de los callbacks entre extensiones; H16 un callback no se puede impedir, la lógica sí |
| **Bench** | Una escena con el arnés de medición | H17 coste de llamadas entre extensiones, dentro de una extensión y de bucle base |

B2 reutiliza `TF1_Alpha` a propósito: el módulo Alpha es idéntico en B1 y B2 y repetirlo no aporta información.

**Almacenamiento de los módulos:** en B1, B2 y B3 el estado vive en **variables globales de extensión (S1)**. Motivo: por el código fuente de v5.6.289 las variables de escena de extensión se descartan al descargar cada escena y las funciones de tipo expresión no pueden recibir variables, por lo que S2 y S3 no son candidatas realistas para el estado de un módulo (E-2, E-3, E-14). `TFProbe` lo comprueba ejecutando el caso. **Contingencia:** si E3 o E4 contradicen esto, se repiten E1 y E6 sobre B1 con la alternativa que resulte viable.

### 2.3 Módulos de prueba

Genéricos, sin lógica de negocio. Todos tienen la misma forma para poder copiar funciones entre extensiones:

| Módulo | Dependencias | Variables (globales de extensión) | Funciones (7) |
|---|---|---|---|
| `Alpha` | — | `AlphaActive` (1), `AlphaValue`, `AlphaTicks`, `AlphaLast`, `AlphaSink` | `Alpha_SetActive`, `Alpha_IsActive`, `Alpha_Add`, `Alpha_Tick`, `Alpha_Value`, `Alpha_Ticks`, `Alpha_LastResultCode` |
| `Beta` | Alpha (obligatoria) | `BetaActive` (1), … | iguales con prefijo `Beta_`; `Beta_Tick` llama a Alpha |
| `Gamma` | Beta (obligatoria) | `GammaActive` (1), … | iguales con prefijo `Gamma_`; `Gamma_Tick` llama a Beta |

Más cuatro funciones solo de medición (`Alpha_BurstBase`, `Alpha_BurstSelf`, `Beta_BurstCrossAlpha`, `Gamma_BurstCrossBeta`). Eventos y parámetros exactos: [guía § 3](POC-01-guia-ejecucion.md#3-estructura-exacta).

La dependencia opcional (`Gamma` → `Alpha`) no se prueba por separado: es el mismo patrón que una obligatoria con otro resultado cuando falta.

## 2b. Comparación previa a la prueba (solo lo verificado)

Sin elegir. Referencias E-n: [investigación § 1b](../01-investigacion/gdevelop-capacidades.md#1b-extensiones-hallazgos-verificados-en-la-fase-2).

| Criterio | B1 una por módulo | B2 agrupaciones | B3 una extensión |
|---|---|---|---|
| Comunicación entre módulos | Llamadas entre extensiones: [HIPÓTESIS] (E-9) | Interna dentro del grupo, externa entre grupos | Siempre interna: no depende de E-9 |
| Variables de extensión | Una colección por extensión (E-1): aislamiento fuerte | Compartidas dentro del grupo | Todas compartidas: aislamiento por convención |
| Orden de ciclo de vida | N callbacks, orden entre extensiones sin documentar (E-5, E-6) | Menos callbacks | Un callback; orden interno controlable. El bucle explícito de [ADR-0003](../07-adr/ADR-0003-modulo-como-extension.md) evita depender de esto |
| Desactivar la lógica de un módulo | Guard por función en las tres | igual | igual |
| Dependencias | Entre extensiones, sin mecanismo formal (E-8); Boot valida | Menos dependencias externas | Ninguna externa |
| Integración en otro proyecto | Varios archivos | Pocos archivos | Un archivo; actualizar toca todo |
| Mantenimiento | Extensiones pequeñas; depurador: [HIPÓTESIS] (E-11) | Intermedio | Extensión grande |
| Trabajo en equipo | Un archivo por módulo con proyecto multiarchivo [DOC]; **POC-08** | Intermedio | Un archivo grande |
| Coste de llamada | [HIPÓTESIS] → E8 | [HIPÓTESIS] | [HIPÓTESIS] |

## 3. Escenarios

Procedimiento, resultado esperado y registro de cada uno: [guía](POC-01-guia-ejecucion.md). Resumen:

| ID | Escenario | Unidad | Hipótesis |
|---|---|---|---|
| **E1** | Llamadas entre módulos y dependencia ausente. **1a** la llamada funciona; **1b** la dependencia existe pero está inactiva (resultado lógico); **1c** la dependencia **no existe** en el proyecto (se elimina `TF1_Alpha` en una copia): qué avisa el editor y qué ocurre al ejecutar | B1, B2, B3 | H1, H4, H5, H8 |
| **E2** | Orden de los callbacks entre extensiones; 3 ejecuciones; efecto de añadir una extensión nueva | LcA, LcB, LcC | H15 |
| **E3** | Vida del valor al cambiar de escena con cinco contadores: global del proyecto (directa), global del proyecto (por parámetro `Variable`), global de extensión, de escena de extensión, de escena (control) | TFProbe | H11 |
| **E4** | Acceso cruzado: leer variables de extensión desde escenas; leer variables del proyecto desde una función; parámetros `Variable` por referencia; patrón de copia de entrada y salida | TFProbe | H12 |
| **E5** | Retornos: tipos de retorno disponibles; exportar y reimportar 100 y 1000 entradas como texto JSON; accesores por índice; tiempos | TFProbe | H13 |
| **E6a** | **Impedir un callback de ciclo de vida:** intentar impedirlo y comprobar que se sigue invocando | LcA, LcB, LcC | H16 |
| **E6b** | **Impedir la lógica funcional:** con el módulo inactivo, `Tick` no cambia estado ni llama a otros módulos, los commands devuelven `ERR_MODULE_INACTIVE`, y al reactivar se reanuda | B1, B2, B3 | H2, H9 |
| **E7** | Depuración y mantenimiento: qué variables aparecen en el depurador, mensajes de error, búsqueda de referencias | todas | H14 |
| **E8** | Rendimiento (§ 4) | Bench | H3, H17 |
| **E9** | Integración: **9a** importar `TF1_Beta` sin `TF1_Alpha` en un proyecto vacío; **9b** reimportar una versión modificada; **9c** número de archivos y pasos por empaquetado | B1, B2, B3 | H4, H7, H10 |

Fuera de alcance: carga de JSON de recursos (POC-02), Storage (POC-06), reloj (POC-04), agentes (POC-05), Git (POC-08), móvil (POC-09).

## 4. Medición de rendimiento (E8)

La cifra de **1000 llamadas por fotograma en menos de 1 ms** es una **referencia experimental**, no un criterio absoluto de aprobación: se informa y se interpreta junto con el contexto.

- **Qué se mide:** el tiempo (ms) de ejecutar un bloque de eventos que realiza 1000 llamadas, con un arnés JavaScript que lee `performance.now()` antes y después del bloque. El JavaScript solo existe en el proyecto desechable; no es código del framework ([ADR-0011](../07-adr/ADR-0011-politica-javascript.md) se refiere al framework).
- **Series (11):** vacía (coste del propio temporizador), bucle de escena, escena→Alpha, bucle base de extensión, Alpha→Alpha, y llamadas Beta→Alpha y Gamma→Beta en B1, B2 y B3.
- **Repetición:** por serie, 60 fotogramas de calentamiento (descartados) y **600 muestras**; cada serie se ejecuta **3 veces** reiniciando la vista previa.
- **Estadísticos:** media, **percentil 95** (rango más cercano) y máximo por serie y ejecución; coste por llamada = (media − media de la serie de referencia) en ms por 1000 llamadas, es decir, µs por llamada.
- **Comparación con el coste base:** cada serie se compara con su serie de referencia (bucle de escena para escena→Alpha; bucle base de extensión para las llamadas dentro y entre extensiones; serie vacía para ambos bucles). Se informa también el cociente entre llamada cruzada y llamada interna.
- **Ruido:** si la media de la misma serie difiere más de un 20 % entre ejecuciones, el resultado es **INCONCLUSIVE** y se repite (umbral propuesto).
- **Qué se hace con 1 ms:** se anota si la media y el p95 de las series de llamada quedan por debajo o por encima y por cuánto; no se descarta ninguna alternativa solo por esa cifra. Pasaría a criterio de decisión únicamente si el usuario lo decide tras ver los datos.

Limitaciones: PC y vista previa de escritorio; la resolución de `performance.now()` y el coste del propio arnés se estiman con la serie vacía; no sustituye al profiler de GDevelop, que se consulta como contraste en E7.

## 5. Desactivación: dos cosas distintas

| | Callback de ciclo de vida | Lógica funcional del módulo |
|---|---|---|
| Qué es | La función `onScenePreEvents` y similares, que el motor registra y llama | `Tick`, commands y queries del módulo |
| ¿Se puede impedir la invocación? | **Aparentemente no**: se registra al cargar la extensión, corre para todas, sin parámetros (E-5). Se comprueba en **E6a** | Sí, con un guard al inicio de cada función pública |
| Qué se prueba | Que el callback **se sigue invocando** con el módulo inactivo, mientras su lógica protegida no se ejecuta | Que con el módulo inactivo no cambia ningún estado, no se llama a otros módulos y se devuelve `ERR_MODULE_INACTIVE` |
| Contadores de prueba | `PreFired` (siempre crece) frente a `PreLogic` (se detiene) | Valor, ticks y resultado antes y después |

E6a no intenta eliminar el callback con trucos: se registran los intentos razonables (cambiar un flag, deshabilitar sus eventos en el editor) y su efecto.

## 6. Criterios de éxito y fracaso

Resultado de cada comprobación: **PASS**, **FAIL**, **INCONCLUSIVE** o **NOT TESTED** (definiciones en la [guía § 8](POC-01-guia-ejecucion.md#8-cómo-clasificar-un-resultado)).

**Mínimos de cualquier variante de D-02** (si fallan, la variante queda descartada o requiere cambio de diseño):
- E1a pasa (salvo B3, trivial).
- E6b pasa: el módulo inactivo no muta estado ni llama a otros.
- E2: el orden es estable en las 3 ejecuciones **o** se demuestra que no hace falta porque el bucle explícito fija el orden.

**Criterios comparativos de D-02** (no eliminan; se pesan):

| Criterio | Cómo se mide |
|---|---|
| Coste de llamada cruzada frente a interna | E8: µs por llamada y cociente |
| Coste de integración | E9: archivos, pasos, errores |
| Robustez ante dependencia ausente | E1c y E9a |
| Mantenimiento | E7 y tamaño de cada extensión |
| Coste de desactivar | E6b: eventos de guard por función |

**Criterios de D-04:**

| Variante | Viable si… | Se descarta si… |
|---|---|---|
| S1 global de extensión | E3 conserva el valor entre escenas; se lee por expresión; E5 exporta e importa | E3 pierde el valor o no es observable (E7) |
| S2 de escena de extensión | Solo como estado transitorio de escena, si E3 confirma que se reinicia | Para estado de partida si E3 confirma el reinicio (esperado) |
| S3 global del proyecto | E4 confirma modificación por referencia con `Variable` **o** el patrón de copia es aceptable | E4 no permite ninguna de las dos formas |

## 7. Qué decisiones podrían cerrarse

| Decisión | Evidencia necesaria | Quién decide |
|---|---|---|
| **D-02** | B1, B2 y B3 cumplen los mínimos y los comparativos permiten recomendar una o un criterio de agrupación | Usuario, con el informe |
| **D-04** | Una variante cumple sus criterios y las otras se descartan o limitan | Usuario, con el informe |
| ADR-0003 | Approved solo si D-02 y D-04 se cierran de forma compatible | Usuario |
| R-03, R-14 a R-17 | Se reevalúan con los resultados | Claude propone, usuario valida |

Este documento **no cierra nada por sí mismo**.

## 8. Qué verificar específicamente en 5.6.289

No se asume que lo leído en `master` o en la wiki actual exista en 5.6.289. Ya se confirmó **leyendo el código del tag `v5.6.289`** (sin ejecutarlo) que existen: variables globales y de escena de extensión con el ciclo de vida descrito, funciones de ciclo de vida por nombre y sin parámetros, tipos de parámetro `Variable` (solo en acciones y condiciones) y `Scene variable (deprecated)`, y los accesos "Extension global variables" y "Extension scene variables". Todo lo demás debe comprobarse en el editor; la lista concreta está en la [guía § 9](POC-01-guia-ejecucion.md#9-qué-verificar-específicamente-en-56289).

## 9. Entregable

Hoja de resultados completada ([plantilla](POC-01-hoja-de-resultados.md)) y evidencias. Condiciones de cierre: [guía § 11](POC-01-guia-ejecucion.md#11-condiciones-para-considerar-poc-01-terminada).

## 10. Procedimiento de análisis posterior

Al recibir la hoja y las capturas, en este orden; el resultado se escribe en `docs/poc/POC-01-informe.md` ([plantilla](../plantillas/poc.md)):

1. **Verificar cada fila:** el valor observado coincide con la captura y el estado sigue la [guía § 8](POC-01-guia-ejecucion.md#8-cómo-clasificar-un-resultado). Se corrigen estados mal asignados y se señalan contradicciones.
2. **Listar FAIL, INCONCLUSIVE y NOT TESTED** con su impacto según la tabla de dependencias de la guía.
3. **Separar causa:** limitación de GDevelop (reproducible, el editor lo impide o contradice la documentación) frente a error de configuración (variable mal nombrada, evento omitido, paso fuera de orden). Se pide repetir lo dudoso antes de concluir.
4. **Comparar B1, B2 y B3:** E1, E6b, E8 (µs por llamada, p95, variación), E9 (archivos y pasos) y E7 (mantenimiento), con los criterios de § 6. Sin ponderar por facilidad de implementación.
5. **Recomendar empaquetado (D-02) y almacenamiento (D-04)** con las condiciones de § 6 y la evidencia citada por ID de fila.
6. **Consecuencias para la arquitectura:** qué documentos habría que revisar (ADR-0003, [contratos § 8](../02-arquitectura/contratos.md#8-límites-de-las-funciones-de-gdevelop-fase-2), R-03 y R-14 a R-17); solo se proponen cambios.
7. **Suficiencia de evidencia:** si hay evidencia suficiente para **proponer** aprobar D-02 y D-04 (mínimos de § 6 cumplidos, pruebas centrales sin INCONCLUSIVE, E8 sin ruido). Si no, qué falta. La aprobación es solo del usuario.

## Relacionado

- [Investigación § 1b](../01-investigacion/gdevelop-capacidades.md#1b-extensiones-hallazgos-verificados-en-la-fase-2) · [Validación § POC](../06-proceso/validacion.md#2-pruebas-de-viabilidad-poc) · [ADR-0003](../07-adr/ADR-0003-modulo-como-extension.md)
