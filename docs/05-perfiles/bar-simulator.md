# Perfil Bar Simulator

| Campo | Valor |
|---|---|
| Estado | Draft (bucle jugable) |
| Propósito | Qué incluye el juego de ejemplo, cómo se juega y qué falta. |
| Alcance | `content/bar/`. |

## Cómo se empieza

1. Se elige una de las tres partidas. Una cinemática, que se puede saltar, presenta el negocio.
2. Se escribe el nombre del negocio y se eligen papel, dificultad, logo y color.
3. **Soy el dueño:** un personaje con tu nombre y aspecto hace el trabajo. En automático busca qué hacer; en manual solo hace lo que pulsas. Mejora trabajando.
4. **Solo dirijo:** no hay personaje. Se empieza con un barman, un camarero y $100 más.

## Cómo se juega

1. Con el bar cerrado se colocan, mueven, giran o venden muebles.
2. Se compran productos. Tardan unos segundos y llegan en cajas a la puerta. Hay que guardarlas o tener un mozo. Con un mínimo, cada producto se pide solo.
3. Al abrir, los clientes entran, se sientan y piden algo que el bar pueda preparar con lo que tiene.
4. Se pulsa el pedido, o al cliente, para encargarlo: lo prepara y lo sirve el dueño. El personal lo hace solo.
5. El cliente consume, paga y se va. A veces deja el asiento sucio. Si espera demasiado o el precio es alto, se marcha y baja la reputación.
6. A medianoche se cierra, se pagan salarios y coste diario, sale el resumen y se guarda la partida.

La satisfacción depende de la espera, el precio y el ambiente. La reputación influye en cuántos clientes llegan. Servir da experiencia: los niveles desbloquean muebles, mejoras, empleados y ampliaciones.

| Control | Acción |
|---|---|
| Arrastrar, WASD o flechas | Mover la cámara |
| Rueda | Zoom |
| R | Girar lo que se coloca |
| Ctrl+Z | Deshacer lo último colocado, hasta abrir |
| C | Centrar la cámara |
| Clic derecho o Escape | Soltar lo que tienes en la mano |
| Supr | Vender el mueble elegido |
| Clic en el suelo | Mandar al dueño a ese sitio |
| Q y E | Cambiar de panel |
| Espacio | Pausar y seguir |

**Zona de trabajo:** en Personal, pulsa la zona de un empleado y arrastra en el local. Solo atenderá las estaciones, asientos y cajas que estén dentro.

**Muros:** en Construir, categoría Muros. Se arrastra para poner varios. No se puede dejar un asiento sin camino: hace falta una puerta.

**Recetas:** en Carta, cada receta enseña sus ingredientes, en verde los que hay y en rojo los que faltan. Al pulsarla sale su ficha, con el coste, la ganancia y un botón para comprar lo necesario.

**Clientes fieles:** quien se va muy contento puede volver otro día con nombre, bebida favorita y más propina. Si se le trata mal varias veces, no vuelve.

**Energía:** el personal se cansa y trabaja lento. Se recupera al acabar el día o en un sofá de personal.

**Oficina:** encargos con plazo, campañas, préstamos y noticias con la previsión del tiempo y la bebida de moda.

**Tiempo:** cada estación dura cinco días. La lluvia trae menos gente y más suciedad, y nadie se sienta en la terraza ni en el jardín.

## Contenido

8 productos, 6 recetas, 20 muebles, 4 tipos de cliente, 4 empleados y el dueño con 6 aspectos, 8 mejoras, 3 ampliaciones, 12 objetivos, 12 logros, 8 cinemáticas, 9 estilos, 3 dificultades, 6 tipos de tiempo, 4 estaciones, 4 campañas, 3 préstamos, 6 encargos, 7 sucesos, 5 investigaciones, 12 efectos visuales y 2 idiomas.

## Estado de los recursos

| Recurso | Origen | Falta |
|---|---|---|
| Los dibujos de `assets/sprites/` | Placeholders dibujados por `tools/placeholders.js`. **No son arte generado con IA** | Arte definitivo; los personajes solo tienen vista frontal y no hay pose sentada |
| Intro de Solarin Studios | Copiada de Lost Signal | Nada |
| `door.wav` | Generado con código para este proyecto | Nada |
| 9 sonidos de `assets/sounds/` | Copiados de Lost Signal | Música de juego y sonidos propios de bar |
| Fuente `VCR_OSD_MONO_1.001.ttf` | Copiada de Lost Signal | **Comprobar su licencia antes de publicar** |

## Pendiente

- Equilibrio: simulados 10 días con cada papel, vendiendo solo cerveza. Los dos aguantan y crecen despacio. Falta ajustarlo jugando.
- Avisar en Personal cuando el equipo no da abasto.

## Relacionado
[Añadir contenido](../08-guias/anadir-contenido.md) · [Arquitectura implementada](../02-arquitectura/implementacion-js.md)
