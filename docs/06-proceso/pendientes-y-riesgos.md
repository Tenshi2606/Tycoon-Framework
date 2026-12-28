# Decisiones pendientes y riesgos

| Campo | Valor |
|---|---|
| Estado | Draft (documento vivo) |
| Propósito | Registro único de decisiones abiertas y riesgos técnicos. |
| Alcance | Todo el framework. Este documento dice **en qué estado** está cada decisión; el detalle técnico vive en el documento o ADR enlazado y no se repite aquí. |
| Última revisión | 2026-12-11, revisión documental del usuario (ver § 3) |

## 1. Decisiones

Estados: **Abierta** (sin opción elegida), **Proposed** (hay una propuesta, pendiente de prueba o revisión), **Decidida (delegada)** (decidida por Claude con autoridad delegada por el usuario en la Fase 3; en vigor y revisable), **Approved** (aprobada por el usuario; solo si no depende de pruebas pendientes).

| ID | Decisión | Estado | Posición actual | Se resuelve con | Detalle en |
|---|---|---|---|---|---|
| D-01 | Cómo cargar las definiciones JSON | **Decidida (delegada)** | Recursos JSON leídos con `getJsonManager().loadJson` | Hecho en exportación web | [ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md) |
| D-02 | Correspondencia entre módulos lógicos y unidades físicas (extensiones) | **Decidida (delegada)** | Un archivo JavaScript por módulo, cargados por la extensión `TycoonFramework` | Hecho en exportación web | [ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md) |
| D-03 | Cómo consume un juego el framework | Proposed | Monorepo durante el desarrollo inicial (framework + perfiles en un solo proyecto). La distribución a juegos (plantilla, extensiones exportadas u otra) se revisa antes de empezar el primer juego | Revisión antes de la Fase 7 | [perfiles § 3](../05-perfiles/perfiles-de-juego.md#3-relación-con-proyectos-gdevelop-decisión-pendiente-d-03) |
| D-04 | Almacenamiento físico del estado de cada módulo | **Decidida (delegada)** | Estado en el contexto de cada módulo (`m.state`), accesible solo por commands y queries | Pruebas automáticas | [ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md) |
| D-05 | Backend de guardado | Proposed | Storage es el candidato principal; File system (solo escritorio) queda como alternativa si POC-06 encuentra límites | POC-06 | [persistencia](../04-sistemas/persistencia.md), [ADR-0006](../07-adr/ADR-0006-persistencia-por-snapshots.md) |
| D-06 | Navegación de NPC | Proposed | Pathfinding por cuadrícula como propuesta inicial; navmesh como alternativa | POC-05 | [NPC § 2](../04-sistemas/npc-y-navegacion.md#2-navegación-propuesta--adr-0009), [ADR-0009](../07-adr/ADR-0009-navegacion-por-cuadricula.md) |
| D-07 | Parámetros temporales de la simulación | Abierta | Se separan cuatro conceptos: frecuencia de actualización, escala de simulación, resolución del calendario y actualización visual. No se fijan valores definitivos antes de POC-04; los valores de los documentos son ejemplos | POC-04 + diseño del primer juego | [reloj § 2](../04-sistemas/simulacion-y-reloj.md#2-cuatro-parámetros-independientes-d-07) |
| D-08 | Versión de GDevelop fijada | Proposed | Verificar primero que el proyecto abre sin errores en la versión actual (5.6.289), después actualizar a un parche concreto y fijarlo en `CLAUDE.md` | Usuario, después de D-09 | [metodología § 4](../06-proceso/metodologia.md#4-git) |
| D-09 | Ubicación del proyecto y control de versiones | Proposed | Secuencia: 1) copia de seguridad, 2) traslado fuera de OneDrive, 3) Git con commit de referencia, 4) conversión a varios archivos y commit | Usuario + POC-08 | [ADR-0010](../07-adr/ADR-0010-proyecto-multiarchivo-y-git.md) |
| D-10 | Idioma | **Approved** | Inglés para identificadores técnicos; español para documentación | — | [ADR-0012](../07-adr/ADR-0012-idioma-identificadores-y-documentacion.md) |

## 2. Riesgos técnicos

| ID | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| R-01 | La carpeta del proyecto está en **OneDrive**; la wiki advierte de corrupción del JSON con sincronización activa [DOC] | Media | Alto | Secuencia de D-09 antes de cualquier implementación, empezando por una copia de seguridad fuera de OneDrive |
| R-02 | Proyecto en un solo archivo JSON → diffs enormes y conflictos | Alta | Medio | Conversión a varios archivos [DOC] como último paso de D-09, ya con Git para poder comparar antes y después |
| R-03 | Llamadas entre extensiones o variables de extensión no se comportan como esperamos | Media | Alto | POC-01 antes del Core, comparando variables de extensión con globales prefijadas (D-04) y distintos repartos en extensiones (D-02); la propiedad lógica del estado se mantiene con cualquier resultado |
| R-04 | Sin carga nativa documentada de JSON de recursos | Media | Medio | POC-02 sobre todas las alternativas de D-01; la opción D (JSON en texto + conversión nativa) sirve de respaldo |
| R-05 | Coste de recorrer colas y estructuras grandes con eventos | Media | Medio | POC-03; frecuencias de actualización por sistema (D-07); JS acotado según ADR-0011 |
| R-06 | Pathfinding costoso con muchos agentes; obstáculos por caja envolvente | Media | Alto | Cola de rutas con presupuesto, `maxAgents`, POC-05; navmesh como alternativa (D-06) |
| R-07 | El movimiento visual no acompaña la escala de simulación | Media | Medio | Separar escala de simulación y actualización visual (D-07); POC-04; escalar la velocidad de los agentes como alternativa |
| R-08 | Límites de tamaño de Storage en web/móvil | Baja-Media | Alto | POC-06 con tamaños crecientes; guardar solo lo no derivable; File system en escritorio como alternativa (D-05) |
| R-09 | Funciones de la wiki o del código `master` que no existen o difieren en el parche usado (E-1, E-2, E-5 y E-13 a E-16 se leyeron también en el tag `v5.6.289`, solo como lectura de código; el resto en `master`) | Media | Medio | Fijar versión tras verificar el proyecto (D-08); comprobar cada función en el editor antes de usarla; POC-01 confirma E-1, E-2 y E-5 en la versión real |
| R-10 | Sobrearquitectura: demasiadas piezas para GDevelop | Media | Alto | Criterios de granularidad; no fijar el reparto en extensiones antes de POC-01 (D-02); ADR para añadir módulos; revisión tras la Fase 3 |
| R-11 | Extensión comunitaria abandonada o con fallos (si D-01 elige la opción A) | Baja | Medio | Encapsular su uso dentro del servicio Data; poder cambiar a B o D sin tocar módulos |
| R-12 | Rendimiento móvil insuficiente | Media | Medio | POC-09 temprano cuando se aborde móvil; `maxAgents` y frecuencias por perfil |
| R-13 | **Inconsistencia entre definiciones y estado persistido:** cambiar o eliminar definiciones puede invalidar referencias de partidas guardadas | Media | Alto | IDs estables; validación de referencias al cargar; política de contenido eliminado; migraciones de guardado. Ver [datos § 7](../03-estandares/datos-y-estado.md#7-ciclo-de-vida-de-las-definiciones-r-13) y [persistencia § 6](../04-sistemas/persistencia.md#6-flujo-de-carga-y-recuperación) |
| R-14 | **Los ciclos de vida de extensión no se pueden desactivar** y corren para todas las extensiones del proyecto, en orden de registro no documentado (E-5, E-6): un módulo "desactivado" seguiría ejecutando sus callbacks | Media | Medio | No usarlos para reglas; solo con guard y sin depender del orden; bucle explícito (ADR-0003); POC-01 E2 y E6 |
| R-15 | **Las funciones no leen variables del proyecto** (decisión del staff; las acciones antiguas están obsoletas y podrían retirarse) (E-3) | Alta | Medio | No depender de ellas; estado dentro de la extensión o pasado por parámetro; POC-01 E4 |
| R-16 | **Retornos escalares** (E-7): colecciones y estructuras solo por índice o por texto JSON, con coste de serialización | Media | Medio | Accesores por índice, límites de tamaño por llamada, POC-01 E5 y POC-03; ver [contratos § 8](../02-arquitectura/contratos.md#8-límites-de-las-funciones-de-gdevelop-fase-2) |
| R-17 | **Sin mecanismo formal de dependencias entre extensiones** (E-8): importar un módulo sin lo que requiere puede dar errores confusos | Media | Medio | Boot valida presencia y versión de contrato; paquete de importación con todas las extensiones; POC-01 E9 |
| R-18 | El proyecto se probó exportado con GDevelop 5.7.290 y jugado en el navegador, pero **no con la vista previa del editor ni en escritorio** | Baja | Medio | Abrirlo en el editor y probar una jornada |
| R-19 | "Extra source files" de las extensiones es una función **experimental** de GDevelop y puede cambiar | Baja | Alto | Pegar los mismos archivos en funciones JavaScript de la extensión ([ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md)) |

## 3. Historial

| Fecha | Cambio |
|---|---|
| 2026-12-11 | Versión inicial (Fase 01). |
| 2026-12-11 | Fase 2: auditoría ([auditoria-fase2.md](auditoria-fase2.md)); diseño de [POC-01](../poc/POC-01-modularidad.md); añadidos R-14 a R-17; R-09 ampliado; D-02 y D-04 siguen **Abiertas** (solo se añadió evidencia). |
| 2026-12-11 | POC-01 rediseñada (v2) y preparada para ejecución manual: [guía](../poc/POC-01-guia-ejecucion.md) y [hoja de resultados](../poc/POC-01-hoja-de-resultados.md). No ejecutada; ninguna decisión cambia de estado. |
| 2026-12-11 | Revisión del usuario: D-10 aprobada (ADR-0012); D-01, D-02, D-04 y D-07 pasan a Abierta sin preferencia fija; D-02/D-04 se reformulan (módulos lógicos vs unidades físicas; propiedad vs almacenamiento); D-08 y D-09 reordenadas; mitigaciones R-01 a R-12 revisadas; añadido R-13. |

## Relacionado

- [Validación § POC](validacion.md#2-pruebas-de-viabilidad-poc) · [ADR](../07-adr/README.md) · [Roadmap](roadmap.md)
| 2026-12-11 | Fase 3, Etapa A: implementados `TF_Core` v0.1.0, dos módulos de ejemplo, `TF_Wiring`, `TF_Profile` y `TF_Demo` en el proyecto. D-02 y D-04 **decididas por delegación** (ADR-0013, ADR-0014); ADR-0015 para el perfil; R-18 y R-19 añadidos; D-01 con nueva evidencia, sigue Abierta. |
| 2026-12-24 | Framework en JavaScript y Bar Simulator jugable: D-01, D-02 y D-04 decididas con ADR-0016; R-18 y R-19 reescritos. |
| 2026-12-24 | v0.3.0: siete módulos nuevos, cámara, paneles y `tools/sync.js`. Quitada la Etapa A en eventos. Contratos cambiados: `World.Size` pasa a `World.Rects` e `Inside`; `Suppliers.Buy` ya no entrega al instante; `Agents.MoveTo` recibe `goals`. |
| 2026-12-24 | v0.4.0: diez módulos nuevos (Owner, Company, Weather, Boosts, Campaigns, Incidents, Research, Loans, Contracts, Trends) y ADR-0017. Contratos cambiados: `m.addGate` devuelve un código en vez de sí o no; se quita el evento `Agents.Arrived` y se usa `Agents.IsAt`; `Building.Place` funciona con el local abierto; `Employees.List` incluye al dueño y `Employees.Staff` cuenta solo a los contratados. Añadido el objeto global `TF_Input`. |
| 2026-12-25 | v0.5.0: seis módulos nuevos (Market, Demand, Rivals, Finance, Hiring, Lighting) y ADR-0018. Añadidos a contratos, sin quitar nada: `Employees.Raise`, `Employees.RaiseCost`, evento `Employees.Quit`; `Employees.List` incluye `traits`, `wage` y `mood`. La interfaz se adapta al tamaño de la pantalla y al dedo. |
| 2026-12-28 | v0.6.0: tres módulos nuevos (Cinematics, Achievements, Regulars) y ADR-0019. Cambios de datos: `create.story` pasa de lista de páginas a id de cinemática. Comportamiento cambiado: un asiento sin paso ya no impide colocar una mesa; la gente entra desde la calle (`World.Entry`) y no desde la puerta; lo colocado y vendido antes de abrir se devuelve entero. `Customers` pasa a la versión 4 y convierte las partidas anteriores. |
