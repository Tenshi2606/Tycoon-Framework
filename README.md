# Tycoon Framework

Framework reutilizable para juegos Tycoon y de gestión 2D top-down en GDevelop, con JavaScript. Incluye Bar Simulator como juego de ejemplo.

## Probarlo

Abre `Tycoon Framework.json` en GDevelop y pulsa Vista previa. Empieza en la intro y pasa al menú.

## Ampliarlo

| Quiero | Guía |
|---|---|
| Añadir productos, recetas, muebles, clientes, empleados, mejoras, ampliaciones, objetivos, papeles, estilos, clima, efectos, noticias del mercado, rivales, rasgos, sucesos, campañas, idiomas, dibujos o sonidos | [Añadir contenido](docs/08-guias/anadir-contenido.md) |
| Añadir una regla nueva | [Crear un módulo](docs/08-guias/crear-un-modulo.md) |
| Entender cómo está hecho | [Arquitectura implementada](docs/02-arquitectura/implementacion-js.md) |

## Comprobar cambios

```powershell
.\tools\run.cmd validate
```

```powershell
.\tools\run.cmd test
```

Después de añadir archivos nuevos, con GDevelop cerrado:

```powershell
.\tools\run.cmd sync
```

Solo hace falta tener GDevelop instalado. Más documentos en [docs/README.md](docs/README.md); qué sigue, en el [roadmap](docs/06-proceso/roadmap.md).
