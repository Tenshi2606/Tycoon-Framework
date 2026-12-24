# Validación y pruebas de viabilidad

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Propósito | Definir cómo se valida cada cambio y qué pruebas de viabilidad (POC) hay que hacer antes de construir el Core. |
| Alcance | Validación estática, pruebas manuales en GDevelop, rendimiento y POC. |

## 1. Niveles de validación

| Nivel | Qué | Cuándo | Quién |
|---|---|---|---|
| V0 Documental | Enlaces válidos, estados correctos, sin contradicciones | Cada cambio de docs | Claude Code |
| V1 Estática | JSON del proyecto parsea; referencias (Links, objetos, variables) existen; datos de contenido válidos (validador `tools/` cuando exista) | Cada cambio | Claude Code |
| V2 Manual en GDevelop | El proyecto abre sin errores; la escena de prueba ejecuta el caso | Cada tarea de implementación | Usuario (con lista de pasos que prepara Claude) |
| V3 Rendimiento | Profiler [DOC] con escenarios fijos | Fin de cada fase y cambios de NPC/simulación | Usuario |
| V4 Plataforma | Exportación PC; Android cuando se aborde móvil | Fin de fase | Usuario |

**Regla:** "JSON válido" no significa "funciona". Todo informe separa lo verificado estáticamente de lo pendiente de probar en GDevelop.

## 2. Pruebas de viabilidad (POC)

Cada POC se hace en un **proyecto o escena desechable** (con rama `poc/` si ya existe Git), y produce un informe `docs/poc/POC-NN.md` (plantilla [poc.md](../plantillas/poc.md)). Resultado posible: Confirmado / Confirmado con límites / Refutado.

| ID | Pregunta | Cómo probar | Desbloquea |
|---|---|---|---|
| **POC-01** | Modularidad en GDevelop: unidades físicas (D-02) y almacenamiento del estado (D-04). **Diseño completo en [POC-01](../poc/POC-01-modularidad.md)** (Planned, pendiente de revisión; no ejecutada) | Proyecto desechable con 3 módulos de prueba en 3 empaquetados (B1, B2, B3) y extensiones auxiliares de almacenamiento, ciclo de vida y medición ([guía](../poc/POC-01-guia-ejecucion.md)) | ADR-0003, D-02, D-04 |
| **POC-02** | ¿Cómo cargar definiciones JSON? Opciones A, B y D de [datos § 5](../03-estandares/datos-y-estado.md#5-carga-de-definiciones-decisión-pendiente-d-01) en vista previa, exportación PC y (opcional) Android | Un JSON de ~200 definiciones | D-01 |
| **POC-03** | ¿Coste de la cola de eventos en variables? Publicar y consumir 50 / 200 / 1000 eventos por tick con "For each child variable" | Escena con contador y profiler | ADR-0004 |
| **POC-04** | Reloj: acumulador de ticks a x1/x2/x4; probar por separado frecuencia de actualización, escala de simulación, resolución del calendario y actualización visual; `ChangeLayerTimeScale` en `World` ¿afecta al pathfinding y animaciones de esa capa sin afectar a `UI`? | 20 agentes moviéndose, cambiar velocidades | ADR-0007, D-07 |
| **POC-05** | Navegación: pathfinding por cuadrícula alineado con World; obstáculos colocados en tiempo de ejecución; detección de ruta imposible; 25/50/100 agentes con cola de rutas | Escena con colocación de bloques | ADR-0009, D-06 |
| **POC-06** | Persistencia: `ToJSON` → Storage (texto) → leer → `JSONToVariableStructure2`; tamaños 50 KB / 500 KB / 2 MB; tiempo de guardado; cerrar y reabrir | Estado sintético de tamaño creciente | ADR-0006, D-05 |
| **POC-07** | Assets: cambiar animación por nombre; crear objeto por nombre desde texto; fallback `missing` | Sprite con 30 animaciones | Assets |
| **POC-08** | Flujo Git tras la secuencia de D-09 (respaldo → traslado → Git → multiarchivo): editar en GDevelop y comprobar diffs legibles | Repositorio real del proyecto | ADR-0010, D-09 |
| **POC-09** (más tarde) | Móvil: input táctil reflejado como ratón, `CursorX` por capa, rendimiento del escenario POC-05 en un Android de gama media | Exportación Android | Compatibilidad móvil |

Estados de una POC: Planned (diseño documentado) → Approved to run (el usuario autoriza ejecutarla) → Done (informe con resultado). Solo una POC en Done permite pasar afirmaciones a [PROBADO].

Orden recomendado (POC-08 depende de D-09, que está en manos del usuario; POC-01 no necesita Git): POC-01 y POC-08 → POC-02 → POC-06 → POC-04 → POC-05 → POC-03 → POC-07. POC-09 cuando se aborde móvil.

## 3. Escenarios de rendimiento de referencia

| Escenario | Contenido | Objetivo inicial PC |
|---|---|---|
| R1 | 40×30 celdas, 100 colocables, 25 agentes, x1 | 60 FPS estables |
| R2 | Igual a x4 | 60 FPS, sin saturación del reloj |
| R3 | 300 colocables, 100 agentes, x4 | ≥ 30 FPS (límite superior esperado) |

Los objetivos son **hipótesis de trabajo**; se ajustan tras POC-05.

## 4. Pruebas manuales tipo por módulo

Cada ficha de módulo debe listar: inicializa con config por defecto; se desactiva sin errores (commands devuelven `ERR_MODULE_INACTIVE`); guarda y carga; carga un guardado sin su sección; publica los eventos documentados.

## 5. Revisión de calidad documental (V0)

- Todos los enlaces relativos apuntan a archivos existentes.
- Cada documento tiene Estado, Propósito y Alcance.
- Ningún documento Approved depende de una POC pendiente.
- Decisiones duplicadas: una decisión se describe en un solo sitio y los demás enlazan.

## Relacionado

- [Metodología](metodologia.md) · [Pendientes y riesgos](pendientes-y-riesgos.md) · [Investigación](../01-investigacion/gdevelop-capacidades.md)
