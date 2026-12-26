# ADR-0015: El perfil de juego es una variable global estructurada que se pasa a `TF_Core` al arrancar

| Campo | Valor |
|---|---|
| Estado | Deprecated: sustituido por [ADR-0016](ADR-0016-modulos-en-archivos-javascript.md) para el código nuevo |
| Fecha | 2026-12-11 |
| Sustituye a / Sustituido por | — (no cierra D-01: definiciones de contenido) |
| Validación requerida | Primera ejecución de `TF_Demo` (pruebas F1, F5 y F7 de la guía) |

## Contexto
- El framework necesita saber qué módulos usa un juego y con qué parámetros, sin editar eventos.
- En el código de 5.6.289 **no hay ninguna acción de eventos que cargue un recurso JSON en una variable**; solo el gestor JSON del runtime en JavaScript (`getJsonManager`) y extensiones concretas (TileMap, DialogueTree) lo usan [DOC: búsqueda en el repositorio, tag v5.6.289]. Cargar archivos JSON obligaría a usar JavaScript.
- El editor de variables de GDevelop permite crear estructuras y arrays anidados sin código.

## Decisión
- El **Game Profile** es una variable global del proyecto, `TF_Profile` (estructura: `ProfileId`, `Config`, `Modules.<Id>.Enabled`, `Modules.<Id>.Config`).
- `TF_Wiring` la pasa a `TF_Core::BeginBoot` (parámetro `variable`); `TF_Core` la copia a su variable `Profile`. A partir de ahí los módulos la leen con `ConfigNumber/ConfigText` y `ModuleConfigNumber/ModuleConfigText`, con valor por defecto.
- Un módulo no listado en el perfil arranca habilitado con sus valores por defecto; una entrada del perfil sin módulo registrado genera un aviso.

## Consecuencias
- Cambiar parámetros o desactivar módulos no requiere tocar eventos.
- El mismo patrón (variable global estructurada → parámetro `variable` → copia dentro del módulo) es el candidato natural para las definiciones de contenido; se evaluará en D-01 junto a las demás opciones, porque los catálogos grandes son más cómodos de editar como archivos.
- Sin JavaScript en el framework para esta etapa ([ADR-0011](ADR-0011-politica-javascript.md)).

## Relacionado
[Guía § 6](../08-guias/uso-del-framework.md#6-configuración-tf_profile) · [Datos § 5](../03-estandares/datos-y-estado.md#5-carga-de-definiciones-decisión-pendiente-d-01)
