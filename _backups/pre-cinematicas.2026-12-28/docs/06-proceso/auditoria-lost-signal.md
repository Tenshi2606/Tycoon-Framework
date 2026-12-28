# Auditoría comparativa: Lost Signal y Tycoon Framework

| Campo | Valor |
|---|---|
| Estado | Draft |
| Propósito | Decidir qué se aprovecha de Lost Signal y qué no. |
| Alcance | Copia de Lost Signal leída el 2026-12-24, sin modificarla. Lectura de código y documentos; no se ejecutó. |

## Resumen

Lost Signal aporta buenas ideas de menús, idiomas, opciones, sonido y guardado, ya probadas en un juego grande. Su código está ligado a los datos de una extracción de disparos, así que se han adaptado las ideas y solo se han copiado recursos: la intro, 9 sonidos y la fuente.

## 1. Reutilizable directamente

| Qué | Uso aquí |
|---|---|
| Intro de Solarin Studios: 16 imágenes y sonido | `assets/intro/`, pantalla `intro`. Misma espera de 2 s y fundido de 0,4 s; ahora se configura en el perfil |
| 9 sonidos de interfaz y ambiente | `assets/sounds/`, con nombres nuevos |
| Fuente VCR OSD Mono | `assets/fonts/`. Licencia sin comprobar |

## 2. Reutilizable con adaptación

| En Lost Signal | Qué se tomó | Qué cambió |
|---|---|---|
| `lsIdioma` | Idioma base y traducción por capas | No reescribe los datos: cada texto se busca por ID (`src/core/i18n.js`) |
| `lsMenu` | Menús definidos con datos | Interfaz más pequeña en modo inmediato (`src/presentation/ui.js`) |
| `lsOpciones` | Opciones que se aplican al momento y se guardan | Solo idioma, sonido y música |
| `lsSonido` | Una sola puerta para todo el sonido | Sin canales, variantes ni fundidos hasta que hagan falta |
| `lsDatos` y guardado con copia | Leer los datos una vez y conservar una copia de la partida | Versiones y migraciones por módulo |
| Validadores de `Herramientas/val` | Comprobar datos antes de abrir el motor | `tools/validate.js`, sin necesitar Python |
| Documento de contratos `13_LIBRERIAS.md` | Contrato escrito por librería | El contrato se declara en el propio módulo y se comprueba al ejecutar |

## 3. Solo como referencia

- Orden de arranque de las librerías escrito a mano. Aquí se calcula con las dependencias.
- Librerías creadas en `runtimeScene.getGame()`. Aquí viven en `gdjs.TF`.
- JavaScript dentro del JSON del proyecto, que ocupa unos 9,5 MB. Aquí son archivos `.js` ([ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md)).
- Scripts para crear armas, enemigos y mapas. Aquí basta editar JSON y validar.

## 4. No conviene trasladar

Combate, armas, enemigos e inteligencia artificial, niveles sin fin, extracción y botín, visión y puntería, puertas y llaves, y multijugador. Son reglas de ese juego y no tienen función en un tycoon.

## Qué había en Tycoon Framework

| Elemento | Decisión |
|---|---|
| Documentación y ADR | Se conservan. La arquitectura vigente está en [implementación](../02-arquitectura/implementacion-js.md) |
| Principios: dueño del estado, commands, queries y eventos, un solo reloj | Se mantienen y ahora están implementados |
| Etapa A en eventos: `TF_Core`, `TF_Wiring`, dos ejemplos, `TF_Profile` y `TF_Demo` | Sin uso en lo nuevo. Se conserva hasta que el usuario decida |
| Autosave antiguo y "Escena sin título" vacía | Eliminados. Hay copia en Git y en `_backups/` |

## Relacionado
[ADR-0016](../07-adr/ADR-0016-modulos-en-archivos-javascript.md) · [Roadmap](roadmap.md)
