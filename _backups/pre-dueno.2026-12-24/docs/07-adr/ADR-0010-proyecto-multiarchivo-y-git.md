# ADR-0010: Proyecto multiarchivo, fuera de OneDrive, con Git

| Campo | Valor |
|---|---|
| Estado | Proposed |
| Fecha | 2026-12-11 |
| Validación requerida | Acción del usuario + POC-08 |

## Contexto
- Estado actual (inspeccionado): `Tycoon Framework.json` es un proyecto de un solo archivo (`folderProject: false`), en `Documents\GDevelop projects` dentro de OneDrive; sin repositorio Git.
- GDevelop permite guardar el proyecto como varios archivos (escenas, eventos externos, diseños externos y extensiones separados) [DOC].
- La wiki advierte que la sincronización activa de OneDrive/Dropbox/Google Drive puede corromper el JSON del proyecto [DOC].

## Opciones consideradas
1. Mantener tal cual. Riesgo de corrupción y diffs ilegibles.
2. Excluir la carpeta de la sincronización de OneDrive, activar multiarchivo, Git.
3. **Mover el proyecto a una carpeta local no sincronizada** (p. ej. `C:\dev\tycoon-framework`), activar multiarchivo, Git con remoto privado como copia de seguridad.

## Decisión
Opción 3 (o 2 si el usuario prefiere no mover). La realiza el usuario; Claude Code no mueve ni modifica el proyecto.

Secuencia obligatoria (revisión 2026-12-11): **1) copia de seguridad → 2) traslado fuera de OneDrive → 3) Git con commit de referencia (proyecto aún en un archivo) → 4) conversión a varios archivos y commit.** Así la conversión queda registrada en Git y se puede comparar o revertir. Después, D-08: fijar la versión de GDevelop. Pasos detallados en [metodología § 4](../06-proceso/metodologia.md#4-git).

## Consecuencias
Las rutas de la carpeta conectada a Claude cambiarán y habrá que reconectarla.

## Relacionado
[Metodología § Git](../06-proceso/metodologia.md#4-git) · [Pendientes D-09](../06-proceso/pendientes-y-riesgos.md)
