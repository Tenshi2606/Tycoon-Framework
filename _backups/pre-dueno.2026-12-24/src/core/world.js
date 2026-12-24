// World: terreno disponible, ocupación y caminos. El terreno es el inicial más las ampliaciones (AddArea).
// La ocupación no se guarda: quien ocupa celdas la repone en restored().
(function () {
  'use strict';
  const key = (x, y) => x + ',' + y;
  const rects = (m) => [[0, 0, m.cfg.width, m.cfg.height]].concat(m.state.areas);
  const inside = (m, x, y) => rects(m).some(([rx, ry, w, h]) => x >= rx && y >= ry && x < rx + w && y < ry + h);
  const cells = (m) => m.tmp.cells || (m.tmp.cells = {}); // "x,y" -> id de quien la ocupa

  gdjs.TF.module({
    id: 'World',
    version: 2,
    migrations: { 2: () => ({ areas: [] }) },
    defaults: { width: 16, height: 8, door: [0, 0] },
    state: () => ({ areas: [] }), // [x, y, ancho, alto]
    commands: {
      AddArea({ rect }, m) { m.state.areas.push(rect.slice()); return m.ok(); },
      Occupy({ id, list }, m) {
        if (list.some(([x, y]) => !inside(m, x, y))) return m.fail('ERR_OUT_OF_BOUNDS');
        if (list.some(([x, y]) => cells(m)[key(x, y)])) return m.fail('ERR_CELL_OCCUPIED');
        list.forEach(([x, y]) => { cells(m)[key(x, y)] = id; });
        return m.ok();
      },
      Release({ id }, m) {
        Object.keys(cells(m)).forEach((k) => { if (cells(m)[k] === id) delete cells(m)[k]; });
        return m.ok();
      },
    },
    queries: {
      Rects: (a, m) => rects(m),
      Inside: ([x, y], m) => inside(m, x, y),
      Door: (a, m) => m.cfg.door,
      At: ([x, y], m) => cells(m)[key(x, y)] || 0,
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
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const x = c[0] + dx, y = c[1] + dy, k = key(x, y);
              if (came[k] !== undefined || !inside(m, x, y) || (cells(m)[k] && !wanted[k])) continue;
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
