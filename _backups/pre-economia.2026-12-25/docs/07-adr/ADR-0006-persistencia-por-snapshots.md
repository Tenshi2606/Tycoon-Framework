# ADR-0006: Guardado propio por snapshots JSON versionados en Storage

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Fecha | 2026-12-11 |
| Validación requerida | POC-06 |

## Contexto
- Save State guarda el estado completo del motor, con perfiles y exclusiones, pero no documenta versionado ni migraciones, y los objetos personalizados no se serializan del todo [DOC].
- Storage guarda números y textos; `ToJSON` y `JSONToVariableStructure2` convierten estructuras ↔ texto [DOC].

## Opciones consideradas
1. **Save State.** Rápido de usar; frágil ante renombrados y sin migraciones.
2. **Snapshots propios por módulo** con `ExportState`/`ImportState` en texto JSON, guardados en Storage.
3. **File system** para escritorio. Solo Windows/macOS/Linux [DOC]; incompatible con el objetivo móvil como única vía.

## Decisión
Opción 2, con Storage como backend candidato principal (D-05, pendiente de POC-06; File system como alternativa en escritorio), versionado en tres niveles (envoltura, módulo, perfil), escritura segura temporal → verificación → `.bak`, y carga "todo o nada".

## Consecuencias
Cada módulo implementa export/import/reset y sus migraciones. La presentación se recrea desde el estado tras cargar.

## Riesgos y pruebas
Tamaño máximo y tiempo de escritura en Storage por plataforma (POC-06). Referencias a definiciones renombradas o eliminadas (R-13): validación al cargar y migraciones.

## Relacionado
[Persistencia](../04-sistemas/persistencia.md)
