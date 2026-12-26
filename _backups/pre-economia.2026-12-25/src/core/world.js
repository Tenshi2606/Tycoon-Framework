// World: terreno disponible, ocupación y caminos. El terreno es el inicial más las ampliaciones (AddArea).
// La ocupación no se guarda: quien ocupa celdas la repone en restored().
(function () {
  'use strict';
  const key = (x, y) => x + ',' + y;
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const rects = (m) => [[0, 0, m.cfg.width, m.cfg.height]].concat(m.state.areas);
  const inside = (m, x, y) => rects(m).some(([rx, ry, w, h]) => x >= rx && y >= ry && x < rx + w && y < ry + h);
  const cells = (m) => m.tmp.cells || (m.tmp.cells = {}); // "x,y" -> { id, walkable }
  const blocked = (m, k) => !!cells(m)[k] && !cells(m)[k].walkable;
  const changed = (m) => { m.tmp.rev = (m.tmp.rev || 0) + 1; };
  // Celdas a las que se llega andando desde la puerta: { "x,y": [x, y] }. Se recalcula solo cuando cambia la ocupación.
  const reach = (m) => {
    if (m.tmp.reach && m.tmp.reachRev === m.tmp.rev) return m.tmp.reach;
    const out = {}, todo = [m.cfg.door];
    out[key(m.cfg.door[0], m.cfg.door[1])] = m.cfg.door;
    while (todo.length) {
      const c = todo.pop();
      SIDES.forEach(([dx, dy]) => {
        const x = c[0] + dx, y = c[1] + dy, k = key(x, y);
        if (out[k] || !inside(m, x, y) || blocked(m, k)) return;
        out[k] = [x, y];
        todo.push(out[k]);
      });
    }
    m.tmp.reach = out;
    m.tmp.reachRev = m.tmp.rev;
    return out;
  };

  gdjs.TF.module({
    id: 'World',
    version: 2,
    migrations: { 2: () => ({ areas: [] }) },
    defaults: { width: 16, height: 8, door: [0, 0] },
    state: () => ({ areas: [] }), // [x, y, ancho, alto]
    commands: {
      AddArea({ rect }, m) { m.state.areas.push(rect.slice()); changed(m); return m.ok(); },
      // walkable: se puede pasar por encima (una puerta, una alfombra)
      Occupy({ id, list, walkable }, m) {
        if (list.some(([x, y]) => !inside(m, x, y))) return m.fail('ERR_OUT_OF_BOUNDS');
        if (list.some(([x, y]) => cells(m)[key(x, y)])) return m.fail('ERR_CELL_OCCUPIED');
        list.forEach(([x, y]) => { cells(m)[key(x, y)] = { id, walkable: !!walkable }; });
        changed(m);
        return m.ok();
      },
      Release({ id }, m) {
        Object.keys(cells(m)).forEach((k) => { if (cells(m)[k].id === id) delete cells(m)[k]; });
        changed(m);
        return m.ok();
      },
    },
    queries: {
      Rects: (a, m) => rects(m),
      Inside: ([x, y], m) => inside(m, x, y),
      Door: (a, m) => m.cfg.door,
      At: ([x, y], m) => (cells(m)[key(x, y)] || { id: 0 }).id,
      Blocked: ([x, y], m) => !inside(m, x, y) || blocked(m, key(x, y)),
      // Cambia cada vez que cambia el terreno o lo que lo ocupa.
      Rev: (a, m) => m.tmp.rev || 0,
      Reachable: ([x, y], m) => !!reach(m)[key(x, y)],
      // ¿Se puede llegar a la celda o quedar a su lado? Sirve para asientos y estaciones, que están ocupadas.
      Touchable: ([x, y], m) => !!reach(m)[key(x, y)] || SIDES.some(([dx, dy]) => reach(m)[key(x + dx, y + dy)]),
      // Celda libre y comunicada con la puerta más cercana a from. avoid: celdas que no valen.
      Nearest({ from, avoid }, m) {
        const skip = {}, all = reach(m);
        (avoid || []).forEach(([x, y]) => { skip[key(x, y)] = true; });
        let best = m.cfg.door, distance = Infinity;
        Object.keys(all).forEach((k) => {
          const d = Math.abs(all[k][0] - from[0]) + Math.abs(all[k][1] - from[1]);
          if (d < distance && !skip[k]) { best = all[k]; distance = d; }
        });
        return best;
      },
      // Camino más corto en 4 direcciones hasta la más cercana de goals, sin la celda de salida; null si no hay.
      // Una meta puede estar ocupada (un asiento). near: se queda en la celda de al lado.
      Path({ from, goals, near }, m) {
        const start = from.map(Math.round), came = { [key(start[0], start[1])]: null }, wanted = {};
        goals.forEach(([x, y]) => { wanted[key(x, y)] = true; });
        let edge = [start];
        while (edge.length) {
          const next = [];
          for (const c of edge) {
            if (wanted[key(c[0], c[1])]) {
              const path = [];
              for (let p = c; came[key(p[0], p[1])]; p = came[key(p[0], p[1])]) path.unshift(p);
              if (near) path.pop();
              return path;
            }
            for (const [dx, dy] of SIDES) {
              const x = c[0] + dx, y = c[1] + dy, k = key(x, y);
              if (came[k] !== undefined || !inside(m, x, y) || (blocked(m, k) && !wanted[k])) continue;
              came[k] = c;
              next.push([x, y]);
            }
          }
          edge = next;
        }
        return null;
      },
    },
  });
})();
