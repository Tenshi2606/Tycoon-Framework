// Agents: personajes que caminan por la cuadrícula. No decide a dónde van: lo pide otro módulo.
// Nadie se queda atrapado: si cambia lo que hay en el local, cada uno busca otro camino y, si está encerrado, pasa a la celda libre más cercana.
(function () {
  'use strict';
  const get = (m, id) => m.state.list.find((a) => a.id === id);
  const cell = (a) => [Math.round(a.x), Math.round(a.y)];
  const route = (m, a) => {
    const path = m.query('World.Path', { from: [a.x, a.y], goals: a.goals, near: a.near });
    a.path = path || [];
    a.lost = !path;
    // Si le cortan el paso ya dentro de la última celda, le falta llegar a su centro.
    if (path && !path.length && !a.near && (a.x % 1 || a.y % 1)) a.path = [cell(a)];
    return !!path;
  };
  const check = (m, a) => {
    if (!m.query('World.Touchable', cell(a))) {
      [a.x, a.y] = m.query('World.Nearest', { from: cell(a) });
      m.emit('Rescued', { id: a.id });
    } else if (!a.path.some((c) => m.query('World.Blocked', c))) return;
    if (a.path.length && !route(m, a)) m.emit('Lost', { id: a.id }); // ya no se puede llegar: decide quien lo mandó
  };
  gdjs.TF.module({
    id: 'Agents',
    version: 2,
    migrations: { 2: (s) => { s.list.forEach((a) => { a.goals = a.path.slice(-1); a.near = false; }); return s; } },
    requires: ['World', 'Clock'],
    defaults: { cellsPerSecond: 2.5 },
    state: () => ({ list: [] }), // { id, look, x, y, path, goals, near, flip, speed }   x, y en celdas; look = id de asset
    commands: {
      Spawn({ look, x, y }, m) {
        const id = m.newId();
        m.state.list.push({ id, look, x, y, path: [], goals: [], near: false, flip: false, speed: 1 });
        return m.ok(id);
      },
      // goals: celdas a las que sirve llegar. near: basta con quedar al lado. speed: 1 = normal.
      MoveTo({ id, goals, near, speed }, m) {
        const a = get(m, id);
        if (!a) return m.fail('ERR_UNKNOWN_ID');
        a.goals = goals;
        a.near = !!near;
        a.speed = speed || 1;
        return route(m, a) ? m.ok() : m.fail('ERR_NO_PATH');
      },
      Stop({ id }, m) { const a = get(m, id); if (a) a.path = []; return m.ok(); },
      Remove({ id }, m) { m.state.list = m.state.list.filter((a) => a.id !== id); return m.ok(); },
    },
    queries: {
      List: (a, m) => m.state.list,
      Get: (id, m) => get(m, id) || null,
      // Ha terminado de andar y está en esa celda
      IsAt: ({ id, x, y }, m) => { const a = get(m, id); return !!a && !a.path.length && Math.abs(a.x - x) + Math.abs(a.y - y) < 0.01; },
    },
    tick(m) {
      const rev = m.query('World.Rev');
      if (m.tmp.rev !== rev) { m.tmp.rev = rev; m.state.list.forEach((a) => check(m, a)); }
      const step = m.cfg.cellsPerSecond / m.query('Clock.TicksPerSecond');
      m.state.list.forEach((a) => {
        let left = step * (a.speed || 1);
        while (a.path.length && left > 1e-9) {
          const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
          if (dx) a.flip = dx < 0;
          if (d <= left) { a.x = tx; a.y = ty; a.path.shift(); left -= d; }
          else { a.x += (dx / d) * left; a.y += (dy / d) * left; left = 0; }
        }
      });
    },
  });
})();
