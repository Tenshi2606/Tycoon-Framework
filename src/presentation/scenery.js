// El barrio alrededor del local: calzada, acera de enfrente, casas, árboles y plantas. Solo es dibujo.
// Qué se dibuja sale de profile.scenery: { houses: [ids], plants: { id: peso }, lamp: id, density: 0 a 1,
//   glow: { id: [[x, y, radio]] } }: puntos del dibujo (en sus píxeles) que alumbran de noche, con su radio en celdas. Sin él solo hay césped.
// El reparto depende solo de la celda, así que no cambia al mover la cámara ni al cargar.
(function () {
  'use strict';
  const TF = gdjs.TF, K = TF.camera;
  const ROAD = 3, FAR = 2 + ROAD; // celdas desde la entrada: 0 y 1 acera (shell.js), 2 a 4 calzada, 5 acera de enfrente
  const hash = (x, y, n) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(n, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  TF.scenery = {
    hash,
    // Qué hay en una celda. rects: [x, y, ancho, alto] del terreno que hay que respetar. street: { dir, entry } o null.
    // -> { road: 'h' | 'v' | '', lamp } | { pavement, lamp } | { house: id } | { plant: id } | null
    at(cfg, rects, street, x, y) {
      // Distancia a la acera, hacia la calle
      const far = (cx, cy) => (street ? (cx - street.entry[0]) * street.dir[0] + (cy - street.entry[1]) * street.dir[1] : -99);
      const k = far(x, y), across = street && street.dir[0] ? y : x;
      // Las farolas se alternan: a un lado de la calzada y al otro.
      if (k >= 2 && k < FAR) return { road: k === 3 ? (street.dir[0] ? 'v' : 'h') : '', lamp: k === 2 && ((across % 5) + 5) % 5 === 2 ? cfg.lamp : undefined };
      if (k === FAR) return { pavement: true, lamp: across % 5 === 0 ? cfg.lamp : undefined };
      // Margen libre junto al local; arriba más, por el rótulo.
      const clear = (cx, cy) => rects.every(([rx, ry, w, h]) => cx < rx - 1 || cx > rx + w || cy < ry - 2 || cy > ry + h) && (far(cx, cy) < 0 || far(cx, cy) > FAR);
      if (!clear(x, y)) return null;
      // Las casas ocupan 3x3 en una cuadrícula de 4x4.
      const bx = Math.floor(x / 4), by = Math.floor(y / 4), ox = bx * 4, oy = by * 4, houses = cfg.houses || [];
      if (houses.length && hash(bx, by, 1) < 0.45 && [0, 1, 2].every((i) => [0, 1, 2].every((j) => clear(ox + i, oy + j)))) {
        if (x === ox && y === oy) return { house: houses[Math.floor(hash(bx, by, 2) * houses.length)] };
        if (x < ox + 3 && y < oy + 3) return null;
      }
      const plants = Object.keys(cfg.plants || {});
      if (!plants.length || hash(x, y, 3) >= cfg.density) return null;
      let pick = hash(x, y, 4) * plants.reduce((n, id) => n + cfg.plants[id], 0);
      return { plant: plants.find((id) => (pick -= cfg.plants[id]) < 0) || plants[0] };
    },
    draw(ctx, at, view) {
      const { ui, s, rt } = ctx, cfg = rt.profile.scenery, app = rt.app, z = s.cam.zoom, one = Math.ceil(32 * z) / 32;
      if (!cfg) return;
      const d = app.query('World.Street'), street = d ? { dir: d, entry: app.query('World.Entry') } : null, rects = app.query('World.Rects').slice();
      // En la pestaña Local se ven las ampliaciones en venta: ahí no se planta nada.
      if (s.tab === 'local' && app.isActive('Expansion')) app.query('Expansion.ForSale').forEach((id) => rects.push(rt.content.areas[id].rect));
     
      const [x0, y0] = K.toCell(s.cam, ui, view.x, view.y).map(Math.floor), [x1, y1] = K.toCell(s.cam, ui, view.x + view.w, view.y + view.h).map(Math.floor);
      // Lo de cada celda no cambia mientras no cambie el terreno: se calcula una vez.
      const terrain = JSON.stringify([rects, street]);
      if (!s.blocks || s.blocks.terrain !== terrain) s.blocks = { terrain, cells: new Map() };
      const cells = s.blocks.cells, glows = (s.glows = []); // [x, y, radio] en celdas; lo usa lights.js
      const draw = (key, id, x, y, up) => {
        const [px, py] = at(x, y);
        ui.sprite(key, id, px, py - up * z, { scale: one });
        ((cfg.glow || {})[id] || []).forEach(([gx, gy, r]) => glows.push([x + gx / 32, y + (gy - up) / 32, r]));
      };
      // De arriba abajo, para que lo de delante tape a lo de detrás; las casas asoman 3 celdas fuera de la vista.
      for (let y = y0 - 3; y <= y1 + 2; y++) {
        for (let x = x0 - 3; x <= x1 + 1; x++) {
          const key = 'sc' + x + ',' + y;
          let c = cells.get(key);
          if (c === undefined) cells.set(key, (c = TF.scenery.at(cfg, rects, street, x, y)));
          if (!c) continue;
          if (c.road !== undefined) {
            draw(key, c.road === 'v' ? 'tile.road_v' : c.road === 'h' ? 'tile.road_h' : 'tile.road', x, y, 0);
            if (c.lamp) draw(key + 'l', c.lamp, x, y, 32);
          }
          else if (c.pavement) { draw(key, 'tile.path', x, y, 0); if (c.lamp) draw(key + 'l', c.lamp, x, y, 32); }
          else if (c.house) draw(key, c.house, x, y, 0);
          else draw(key, c.plant, x, y, 24);
        }
      }
    },
  };
})();
