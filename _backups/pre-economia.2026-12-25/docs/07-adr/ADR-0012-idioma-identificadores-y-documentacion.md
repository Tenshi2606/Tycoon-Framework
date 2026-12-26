# ADR-0012: Inglés para identificadores técnicos, español para documentación

| Campo | Valor |
|---|---|
| Estado | Approved (aprobada por el usuario en la revisión del 2026-12-11; no depende de pruebas) |
| Fecha | 2026-12-11 |
| Resuelve | D-10 |
| Validación requerida | Ninguna |

## Contexto
El usuario trabaja en español. Los identificadores técnicos (módulos, funciones, eventos, variables, IDs) se comparten con la API de GDevelop, que está en inglés, y con la convención oficial de nombres de funciones (por ejemplo, condiciones que empiezan por "Is" [DOC]).

## Opciones consideradas
1. Todo en español.
2. Todo en inglés.
3. Identificadores técnicos en inglés; documentación en español.

## Decisión
Opción 3.
- **Inglés:** nombres de módulos, extensiones, funciones, commands, queries, eventos, códigos de resultado, variables, objetos, IDs de definición, claves de configuración y de datos.
- **Español:** documentación en `docs/`, `CLAUDE.md`, comentarios explicativos en eventos y fichas de tarea.
- Los textos visibles para el jugador no son identificadores: se gestionan por clave de texto (ver [estándares § 2](../03-estandares/datos-y-estado.md#2-convenciones-de-nombres)).

## Consecuencias
Las tablas de convenciones de [estándares de datos](../03-estandares/datos-y-estado.md) aplican esta regla. Los mensajes de commit no están cubiertos por esta decisión (ver [metodología § 4](../06-proceso/metodologia.md#4-git)).

## Relacionado
[Pendientes D-10](../06-proceso/pendientes-y-riesgos.md) · [ADR-0005](ADR-0005-datos-separados-por-tipo.md)
