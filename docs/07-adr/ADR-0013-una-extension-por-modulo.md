# ADR-0013: Una extensión por módulo; el Core en una sola extensión (`TF_Core`)

| Campo | Valor |
|---|---|
| Estado | Deprecated: sustituido por [ADR-0016](ADR-0016-modulos-en-archivos-javascript.md) para el código nuevo |
| Fecha | 2026-12-11 |
| Sustituye a / Sustituido por | Cierra D-02. Concreta la unidad física que [ADR-0003](ADR-0003-modulo-como-extension.md) dejaba abierta |
| Validación requerida | Primera ejecución de `TF_Demo` en el editor ([guía § 2](../08-guias/uso-del-framework.md#2-cómo-probar-la-demo)); coste por llamada con POC-01 E8 cuando se ejecute |

## Contexto
- Las variables de extensión pertenecen a una extensión y solo esa extensión las usa (E-1, E-4) [DOC código 5.6.289]. Una extensión es, por tanto, la única frontera real de encapsulación de estado que ofrece GDevelop.
- Las funciones de una extensión se declaran como acciones, condiciones y expresiones de la plataforma, con el prefijo `Extensión::` [DOC código: `MetadataDeclarationHelper.cpp`]; las extensiones de la tienda las llaman entre sí del mismo modo. La llamada entre extensiones no se ha **ejecutado** todavía en este proyecto.
- Un juego elige qué módulos usa; reutilizar un módulo es importar su extensión.
- El usuario pide evitar decenas de extensiones diminutas.

## Opciones consideradas
1. **Una extensión por módulo** (B1): aislamiento de estado real; un archivo por módulo para importar; más llamadas entre extensiones.
2. **Paquetes por dominio** (B2): menos extensiones; los módulos de un paquete comparten espacio de variables (aislamiento solo por convención) y un juego importa módulos que quizá no usa.
3. **Una sola extensión** (B3): un archivo; ningún aislamiento; conflictos al trabajar en paralelo.

## Decisión
- **Core:** una sola extensión `TF_Core`. Sus servicios (Boot, registro, configuración, diagnóstico y, en etapas siguientes, Clock, Flow…) se usan siempre juntos, así que separarlos no aporta reutilización. Si un servicio crece mucho o es opcional, se extrae con un ADR.
- **Módulos:** **una extensión por módulo**, nombre `TF_<ModuleId>` (o `<Prefijo>_<ModuleId>` en módulos de un juego). Módulo lógico = extensión = unidad de reutilización.
- **Contra la fragmentación:** antes de crear un módulo se aplican los criterios de granularidad de [módulos § 1](../02-arquitectura/modulos.md#1-criterios-de-granularidad); lo que no los cumple se integra en el módulo vecino en lugar de crear otra extensión. Con la lista actual se esperan unas 10 a 12 extensiones de módulo, no decenas.

## Consecuencias
- Añadir un módulo = crear o importar su extensión + 3 acciones en `TF_Wiring` (+ entrada opcional en el perfil).
- Toda comunicación entre módulos pasa por funciones públicas: el contrato es explícito y localizable con la búsqueda del editor.
- Los bucles intensivos (por ejemplo, recorrer cientos de agentes) deben vivir **dentro** de un módulo, no en llamadas repetidas entre extensiones, hasta medir el coste (R-19).

## Riesgos y pruebas
- R-19: coste de llamada entre extensiones sin medir. Si resulta alto, se agrupan los módulos que más se llaman entre sí (opción 2 parcial) sin cambiar sus contratos.
- La primera ejecución de `TF_Demo` confirma la llamada entre extensiones (`TF_ExampleReporter` → `TF_ExampleCounter` → `TF_Core`).

## Relacionado
[ADR-0014](ADR-0014-estado-en-variables-de-extension.md) · [POC-01](../poc/POC-01-modularidad.md) · [Guía de uso](../08-guias/uso-del-framework.md)
