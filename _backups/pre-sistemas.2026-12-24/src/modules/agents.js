// Agents: personajes que caminan por la cuadrícula. No decide a dónde van: lo pide otro módulo.
(function () {
  'use strict';
  const get = (m, id) => m.state.list.find((a) => a.id === id);
  gdjs.TF.module({
    id: 'Agents',
    requires: ['World', 'Clock'],
    defaults: { cellsPerSecond: 2.5 },
    state: () => ({ list: [] }), // { id, look, x, y, path, flip }   x, y en celdas; look = id de asset
    commands: {
      Spawn({ look, x, y }, m) {
        const id = m.newId();
        m.state.list.push({ id, look, x, y, path: [], flip: false });
        return m.ok(id);
      },
      MoveTo({ id, x, y }, m) {
        const a = get(m, id);
        if (!a) return m.fail('ERR_UNKNOWN_ID');
        const path = m.query('World.Path', { from: [a.x, a.y], to: [x, y] });
        if (!path) return m.fail('ERR_NO_PATH');
        a.path = path;
        if (!path.length) m.emit('Arrived', { id });
        return m.ok();
      },
      Remove({ id }, m) { m.state.list = m.state.list.filter((a) => a.id !== id); return m.ok(); },
    },
    queries: { List: (a, m) => m.state.list, Get: (id, m) => get(m, id) || null },
    tick(m) {
      const step = m.cfg.cellsPerSecond / m.query('Clock.TicksPerSecond');
      m.state.list.forEach((a) => {
        let left = step;
        while (a.path.length && left > 1e-9) {
          const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
          if (dx) a.flip = dx < 0;
          if (d <= left) { a.x = tx; a.y = ty; a.path.shift(); left -= d; if (!a.path.length) m.emit('Arrived', { id: a.id }); }
          else { a.x += (dx / d) * left; a.y += (dy / d) * left; left = 0; }
        }
      });
    },
  });
})();
