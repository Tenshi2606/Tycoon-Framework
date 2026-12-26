// Cámara del local: arrastrar, WASD o flechas para moverla; rueda, + y - para el zoom.
// x, y = punto del mundo (en píxeles del dibujo original, 32 por celda) que está en el centro de la vista.
(function () {
  'use strict';
  const TF = gdjs.TF, V = TF.view;
  const ZOOMS = [1, 1.5, 2, 3, 4], SPEED = 700, DRAG = 6; // SPEED: píxeles de pantalla por segundo; DRAG: píxeles para que un clic pase a ser arrastre
  const view = (ui) => ({ x: 0, y: V.TOP, w: ui.width - V.SIDE, h: ui.height - V.TOP - V.BOTTOM });

  Object.assign(TF.camera, {
    view,
    // bounds: [x0, y0, x1, y1] en celdas
    create: ([x0, y0, x1, y1]) => ({ x: (x0 + x1) * 16, y: (y0 + y1) * 16 - 16, zoom: 1.5 }),
    cell: (cam) => 32 * cam.zoom,
    // Celda -> pantalla
    toScreen(cam, ui, x, y) {
      const v = view(ui);
      return [Math.round(v.x + v.w / 2 + (x * 32 - cam.x) * cam.zoom), Math.round(v.y + v.h / 2 + (y * 32 - cam.y) * cam.zoom)];
    },
    // Pantalla -> celda (con decimales)
    toCell(cam, ui, sx, sy) {
      const v = view(ui);
      return [((sx - v.x - v.w / 2) / cam.zoom + cam.x) / 32, ((sy - v.y - v.h / 2) / cam.zoom + cam.y) / 32];
    },
    // Mueve la cámara. ctx.s.press queda con lo que se está pulsando: { x, y, moved }.
    // hold: una herramienta está usando el botón izquierdo, así que solo arrastra el derecho.
    update({ ui, s, dt }, inView, hold, [x0, y0, x1, y1]) {
      const cam = s.cam, step = (SPEED * dt) / cam.zoom;
      const axis = (a, b, c, d) => (ui.held(c) || ui.held(d) ? 1 : 0) - (ui.held(a) || ui.held(b) ? 1 : 0);
      if (ui.enabled) {
        cam.x += axis(65, 37, 68, 39) * step;
        cam.y += axis(87, 38, 83, 40) * step;
      }
      if (ui.multi) {
        // Dos dedos: mover y pellizcar
        const c = s.pan, on = ui.mouseX > -999; // al levantar los dedos no hay posición
        if (c && on && ui.enabled) { cam.x -= (ui.mouseX - c.x) / cam.zoom; cam.y -= (ui.mouseY - c.y) / cam.zoom; c.scale *= ui.pinch; }
        s.pan = on ? { x: ui.mouseX, y: ui.mouseY, scale: c ? c.scale : 1 } : null;
        s.press = null;
      } else s.pan = null;
      if (!ui.multi && inView && (ui.pressed || (ui.right && !s.press))) s.press = { x: ui.mouseX, y: ui.mouseY, fromX: cam.x, fromY: cam.y, moved: false, right: !ui.pressed };
      const p = s.press;
      if (p && (ui.down || ui.right)) {
        if (Math.abs(ui.mouseX - p.x) > DRAG || Math.abs(ui.mouseY - p.y) > DRAG) p.moved = true;
        if (p.moved && (p.right || !hold)) { cam.x = p.fromX - (ui.mouseX - p.x) / cam.zoom; cam.y = p.fromY - (ui.mouseY - p.y) / cam.zoom; }
      }
      const pinch = s.pan && (s.pan.scale > 1.3 ? 1 : s.pan.scale < 0.77 ? -1 : 0);
      if (pinch) s.pan.scale = 1;
      const wheel = (pinch || 0) + (inView ? ui.wheel : 0) + (ui.enabled ? (ui.key(107) || ui.key(187) ? 1 : 0) - (ui.key(109) || ui.key(189) ? 1 : 0) : 0);
      const next = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(cam.zoom) + Math.sign(wheel)))];
      if (next !== cam.zoom) {
        // El punto bajo el ratón no se mueve.
        const at = TF.camera.toCell(cam, ui, ui.mouseX, ui.mouseY), keep = inView || pinch;
        cam.zoom = next;
        if (keep) { const now = TF.camera.toCell(cam, ui, ui.mouseX, ui.mouseY); cam.x += (at[0] - now[0]) * 32; cam.y += (at[1] - now[1]) * 32; }
      }
      cam.x = Math.max(x0 * 32, Math.min(x1 * 32, cam.x));
      cam.y = Math.max(y0 * 32 - 32, Math.min(y1 * 32, cam.y));
    },
  });
})();
