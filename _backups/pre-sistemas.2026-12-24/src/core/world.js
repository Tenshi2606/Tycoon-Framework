// World: cuadrícula, ocupación y caminos. No guarda la ocupación: quien ocupa celdas la repone en restored().
(function () {
  'use strict';
  const key = (x, y) => x + ',' + y;
  const inside = (m, x, y) => x >= 0 && y >= 0 && x < m.cfg.width && y < m.cfg.height;
  const cells = (m) => m.tmp.cells || (m.tmp.cells = {}); // "x,y" -> id de quien la ocupa

  gdjs.TF.module({
    id: 'World',
    defaults: { width: 16, height: 8, door: [0, 0] },
    commands: {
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
      Size: (a, m) => [m.cfg.width, m.cfg.height],
      Door: (a, m) => m.cfg.door,
      At: ([x, y], m) => cells(m)[key(x, y)] || 0,
      // Camino más corto en 4 direcciones, sin la celda de salida; null si no hay. El destino puede estar ocupado (un asiento).
      Path({ from, to }, m) {
        const start = from.map(Math.round), came = { [key(start[0], start[1])]: null };
        let edge = [start];
        while (edge.length) {
          const next = [];
          for (const c of edge) {
            if (c[0] === to[0] && c[1] === to[1]) {
              const path = [];
              for (let p = c; came[key(p[0], p[1])]; p = came[key(p[0], p[1])]) path.unshift(p);
              return path;
            }
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const x = c[0] + dx, y = c[1] + dy, k = key(x, y);
              if (came[k] !== undefined || !inside(m, x, y)) continue;
              if (cells(m)[k] && !(x === to[0] && y === to[1])) continue;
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
