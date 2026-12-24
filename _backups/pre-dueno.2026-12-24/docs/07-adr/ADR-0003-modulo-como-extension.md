# ADR-0003: Módulos como unidades lógicas con contrato en extensiones de eventos; cableado explícito

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Fecha | 2026-12-11 |
| Validación requerida | POC-01 |
| Nota (Fase 3) | La unidad física (D-02) y el almacenamiento (D-04) se decidieron en [ADR-0013](ADR-0013-una-extension-por-modulo.md) y [ADR-0014](ADR-0014-estado-en-variables-de-extension.md); el cableado explícito está implementado en `TF_Wiring` |

## Contexto
Necesitamos unidades con contrato público, estado propio y reutilizables entre juegos.
- Funciones con parámetros y retorno, agrupadas en extensiones; variables de extensión; funciones de ciclo de vida por extensión [DOC].
- La wiki muestra que las funciones sustituyen a los eventos externos para lógica reutilizable [DOC].
- Los eventos externos dependen del contexto de la escena que los enlaza [HIPÓTESIS coherente con DOC].
- Los ciclos de vida se registran en arrays globales y se ejecutan en orden de registro para todas las extensiones del proyecto, sin parámetros y sin posibilidad de apagarlos [DOC código]; el orden de registro entre extensiones es [HIPÓTESIS] (POC-01 E2).
- Las funciones no leen variables globales del proyecto (decisión del staff) y devuelven solo valores escalares [DOC foro/wiki]. Ver [investigación § 1b](../01-investigacion/gdevelop-capacidades.md#1b-extensiones-hallazgos-verificados-en-la-fase-2).

## Opciones consideradas
1. **Eventos externos por módulo.** Simple, pero sin parámetros ni encapsulación; acoplado a nombres de objetos.
2. **Extensión por módulo con `onScenePreEvents` propio.** Encapsulado, pero el orden entre módulos no está garantizado y la pausa/aceleración quedaría repartida.
3. **Extensión por módulo + bucle explícito** en un evento externo `TF_Loop` que llama `Tick` de cada módulo activo en el orden validado.

## Decisión
Opción 3. Los ciclos de vida de extensión solo se usan para inicializar estado interno vacío, nunca para reglas de simulación.

Se distinguen dos niveles (revisión 2026-12-11):
- **Módulo lógico:** responsabilidad, estado propio y contrato público. Es lo que fija este ADR.
- **Unidad física:** la extensión que aloja uno o varios módulos. **No se fija** aquí: D-02 queda abierta hasta que POC-01 compare una extensión por módulo, agrupaciones y una sola extensión.
- Del mismo modo, la **propiedad lógica** del estado es fija (cada módulo es dueño del suyo), pero su **almacenamiento físico** (variables de extensión o globales `TF_State_<Modulo>`) es D-04, abierta hasta POC-01.

## Consecuencias
- Añadir un módulo a un juego implica añadirlo al cableado (`TF_Wiring`) además de al perfil.
- Se necesita verificar en POC-01: llamadas entre extensiones, repartos alternativos en extensiones, vida y visibilidad de variables de extensión frente a globales prefijadas, acceso a globales, coste por llamada.

## Riesgos y pruebas
Cualquier resultado de POC-01 mantiene el contrato público y la propiedad lógica del estado; solo cambia dónde se alojan las funciones y el estado.

## Evidencia pendiente y criterios
El diseño de [POC-01](../poc/POC-01-modularidad.md) define las pruebas y los criterios de éxito/fracaso con los que se podrá cerrar D-02 y D-04. Este ADR sigue **Proposed**.

## Relacionado
[Arquitectura general § 2](../02-arquitectura/arquitectura-general.md#2-materialización-en-gdevelop-propuesta) · [Investigación § 1](../01-investigacion/gdevelop-capacidades.md#1-organización-de-lógica-escenas-eventos-externos-funciones-y-extensiones)
