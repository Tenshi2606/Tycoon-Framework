// World: terreno disponible, ocupación y caminos. El terreno es el inicial más las ampliaciones (AddArea).
// La ocupación no se guarda: quien ocupa celdas la repone en restored().
// Entrada: si la puerta está en un borde, fuera hay unas celdas de acera (porch) por las que se llega; se anda por ellas, pero no se construye.
(function () {
  'use strict';
  const key = (x, y) => x + ',' + y;
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const NONE = {};
  const rects = (m) => [[0, 0, m.cfg.width, m.cfg.height]].concat(m.state.areas);
  const inside = (m, x, y) => rects(m).some(([rx, ry, w, h]) => x >= rx && y >= ry && x < rx + w && y < ry + h);
  // Hacia dónde queda la calle desde la puerta, o null si la puerta no está en un borde del local inicial.
  const street = (m) => {
    const [x, y] = m.cfg.door, { width, height } = m.cfg;
    return x === 0 ? [-1, 0] : x === width - 1 ? [1, 0] : y === height - 1 ? [0, 1] : y === 0 ? [0, -1] : null;
  };
  const porch = (m) => {
    if (m.tmp.porch) return m.tmp.porch;
    const out = (m.tmp.porch = {}), d = street(m), [x, y] = m.cfg.door;
    for (let i = 1; d && i <= m.cfg.porch; i++) out[key(x + d[0] * i, y + d[1] * i)] = true;
    return out;
  };
  const walk = (m, x, y) => inside(m, x, y) || !!porch(m)[key(x, y)];
  const cells = (m) => m.tmp.cells || (m.tmp.cells = {}); // "x,y" -> { id, walkable }
  const blocked = (m, k) => !!cells(m)[k] && !cells(m)[k].walkable;
  const changed = (m) => { m.tmp.rev = (m.tmp.rev || 0) + 1; };
  // Celdas a las que se llega andando desde la puerta: { "x,y": [x, y] }. Se recalcula solo cuando cambia la ocupación.
  const reach = (m) => {
    if (m.tmp.reach && m.tmp.reachRev === m.tmp.rev) return m.tmp.reach;
    m.tmp.reachRev = m.tmp.rev;
    return (m.tmp.reach = flood(m, 0, NONE));
  };
  // without: id que se ignora. added: { "x,y": true } celdas que se cierran. Sirve para probar un cambio sin hacerlo.
  const flood = (m, without, added) => {
    const out = {}, todo = [m.cfg.door], all = cells(m);
    out[key(m.cfg.door[0], m.cfg.door[1])] = m.cfg.door;
    while (todo.length) {
      const c = todo.pop();
      SIDES.forEach(([dx, dy]) => {
        const x = c[0] + dx, y = c[1] + dy, k = key(x, y);
        if (out[k] || added[k] || (all[k] && !all[k].walkable && all[k].id !== without) || !walk(m, x, y)) return;
        out[k] = [x, y];
        todo.push(out[k]);
      });
    }
    return out;
  };
  const beside = (all, x, y) => !!all[key(x, y)] || SIDES.some(([dx, dy]) => all[key(x + dx, y + dy)]);
  // ¿Se puede ocupar? without: id que se ignora.
  const fits = (m, list, without) => (list.some(([x, y]) => !inside(m, x, y)) ? 'ERR_OUT_OF_BOUNDS' : list.some(([x, y]) => cells(m)[key(x, y)] && cells(m)[key(x, y)].id !== without) ? 'ERR_CELL_OCCUPIED' : 'OK');

  gdjs.TF.module({
    id: 'World',
    version: 2,
    migrations: { 2: () => ({ areas: [] }) },
    defaults: { width: 16, height: 8, door: [0, 0], porch: 2 },
    state: () => ({ areas: [] }), // [x, y, ancho, alto]
    commands: {
      AddArea({ rect }, m) { m.state.areas.push(rect.slice()); changed(m); return m.ok(); },
      // walkable: se puede pasar por encima (una puerta, una alfombra)
      Occupy({ id, list, walkable }, m) {
        const code = fits(m, list, 0);
        if (code !== 'OK') return m.fail(code);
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
      // Por dónde llega y se va la gente: el final de la acera, o la puerta si no hay.
      Entry: (a, m) => { const d = street(m), n = m.cfg.porch, [x, y] = m.cfg.door; return d && n ? [x + d[0] * n, y + d[1] * n] : [x, y]; },
      Street: (a, m) => street(m),
      At: ([x, y], m) => (cells(m)[key(x, y)] || { id: 0 }).id,
      Blocked: ([x, y], m) => !walk(m, x, y) || blocked(m, key(x, y)),
      // Cambia cada vez que cambia el terreno o lo que lo ocupa.
      Rev: (a, m) => m.tmp.rev || 0,
      Reachable: ([x, y], m) => !!reach(m)[key(x, y)],
      // ¿Se puede llegar a la celda o quedar a su lado? Sirve para asientos y estaciones, que están ocupadas.
      Touchable: ([x, y], m) => beside(reach(m), x, y),
      // Prueba a poner id en list sin hacerlo. { code, touchable(celda) }: cómo quedaría el paso.
      Plan({ id, list, walkable }, m) {
        const code = fits(m, list, id), added = {};
        if (code !== 'OK') return { code };
        if (!walkable) list.forEach(([x, y]) => { added[key(x, y)] = true; });
        const all = flood(m, id, added);
        return { code, touchable: ([x, y]) => beside(all, x, y) };
      },
      // Celda libre y comunicada con la puerta más cercana a from. avoid: celdas que no valen.
      Nearest({ from, avoid }, m) {
        const skip = {}, all = reach(m);
        (avoid || []).forEach(([x, y]) => { skip[key(x, y)] = true; });
        let best = m.cfg.door, distance = Infinity;
        Object.keys(all).forEach((k) => {
          const d = Math.abs(all[k][0] - from[0]) + Math.abs(all[k][1] - from[1]);
          if (d < distance && !skip[k] && !porch(m)[k]) { best = all[k]; distance = d; }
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
              if (came[k] !== undefined || !walk(m, x, y) || (blocked(m, k) && !wanted[k])) continue;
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
