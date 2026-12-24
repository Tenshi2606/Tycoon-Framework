# Perfil Bar Simulator

| Campo | Valor |
|---|---|
| Estado | Draft (bucle jugable) |
| Propósito | Qué incluye el juego de ejemplo, cómo se juega y qué falta. |
| Alcance | `content/bar/`. |

## Cómo se juega

1. Con el bar cerrado se colocan, mueven, giran o venden muebles.
2. Se compran productos. Tardan unos segundos y llegan en cajas a la puerta. Hay que guardarlas o tener un mozo. Con un mínimo, cada producto se pide solo.
3. Al abrir, los clientes entran, se sientan y piden algo que el bar pueda preparar con lo que tiene.
4. Se pulsa el pedido, o al cliente, para prepararlo y para servirlo. El barman y el camarero lo hacen solos.
5. El cliente consume, paga y se va. A veces deja el asiento sucio. Si espera demasiado o el precio es alto, se marcha y baja la reputación.
6. A medianoche se cierra, se pagan salarios y coste diario, sale el resumen y se guarda la partida.

La satisfacción depende de la espera, el precio y el ambiente. La reputación influye en cuántos clientes llegan. Servir da experiencia: los niveles desbloquean muebles, mejoras, empleados y ampliaciones.

| Control | Acción |
|---|---|
| Arrastrar, WASD o flechas | Mover la cámara |
| Rueda | Zoom |
| R | Girar lo que se coloca |
| Clic derecho o Escape | Soltar lo que tienes en la mano |
| Supr | Vender el mueble elegido |

**Zona de trabajo:** en Personal, pulsa la zona de un empleado y arrastra en el local. Solo atenderá las estaciones, asientos y cajas que estén dentro.

## Contenido

6 productos, 4 recetas, 12 muebles, 4 tipos de cliente, 4 empleados, 8 mejoras, 3 ampliaciones, 10 objetivos y 2 idiomas.

## Estado de los recursos

| Recurso | Origen | Falta |
|---|---|---|
| 70 dibujos de `assets/sprites/` | Placeholders dibujados por `tools/placeholders.js`. **No son arte generado con IA** | Arte definitivo; los personajes solo tienen vista frontal y no hay pose sentada |
| Intro de Solarin Studios | Copiada de Lost Signal | Nada |
| 9 sonidos de `assets/sounds/` | Copiados de Lost Signal | Música de juego y sonidos propios de bar |
| Fuente `VCR_OSD_MONO_1.001.ttf` | Copiada de Lost Signal | **Comprobar su licencia antes de publicar** |

## Pendiente

- Equilibrio: simulado 12 días. Atendiendo a mano se gana dinero todos los días; con solo tres empleados se va justo a partir del cuarto día. Falta ajustarlo jugando.
- Avisar en Personal cuando el equipo no da abasto.

## Relacionado
[Añadir contenido](../08-guias/anadir-contenido.md) · [Arquitectura implementada](../02-arquitectura/implementacion-js.md)
