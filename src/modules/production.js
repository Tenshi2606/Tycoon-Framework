// Production: prepara recetas en estaciones. Cada estación hace un trabajo a la vez y lo guarda hasta que se recoge.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('recipes', { station: 'string', seconds: 'number', ingredients: 'amounts:items', price: 'number' });
  TF.stat('production.speed', 'percent');
  const free = (m, type) => m.query('Building.Stations', type).filter((s) => !m.state.jobs.some((j) => j.station === s.id));
  const canStart = (m, recipe) => {
    const def = m.data('recipes')[recipe];
    if (!def) return 'ERR_UNKNOWN_DEF';
    if (!m.query('Building.Stations', def.station).length) return 'ERR_NO_STATION';
    if (!m.query('Inventory.Has', def.ingredients)) return 'ERR_NO_STOCK';
    return free(m, def.station).length ? 'OK' : 'ERR_STATION_BUSY';
  };

  TF.module({
    id: 'Production',
    requires: ['Clock', 'Building', 'Inventory'],
    state: () => ({ jobs: [] }), // { ref, recipe, station, left, total }
    restored(m) { m.state.jobs = m.state.jobs.filter((j) => m.data('recipes')[j.recipe]); },
    commands: {
      // ref: identificador de quien lo pide (por ejemplo, un pedido)
      // station: opcional; si no se indica, usa la primera libre
      Start({ recipe, ref, station }, m) {
        const code = canStart(m, recipe);
        if (code !== 'OK') return m.fail(code);
        const def = m.data('recipes')[recipe], total = m.query('Clock.Ticks', def.seconds / Math.max(0.2, 1 + m.bonus('production.speed')));
        const list = free(m, def.station), at = station ? list.find((s) => s.id === station) : list[0];
        if (!at) return m.fail('ERR_STATION_BUSY');
        m.call('Inventory.Remove', { items: def.ingredients });
        m.state.jobs.push({ ref, recipe, station: at.id, left: total, total });
        return m.ok(at.id);
      },
      // Libera la estación: al recoger lo terminado o al tirar lo que ya nadie quiere.
      Clear({ ref }, m) { m.state.jobs = m.state.jobs.filter((j) => j.ref !== ref); return m.ok(); },
    },
    queries: {
      Jobs: (a, m) => m.state.jobs,
      CanStart: (recipe, m) => canStart(m, recipe),
      InStock: (recipe, m) => m.query('Inventory.Has', m.data('recipes')[recipe].ingredients),
      // Cuántas se pueden preparar con lo que hay en el almacén.
      Servings: (recipe, m) => { const need = m.data('recipes')[recipe].ingredients; return Math.min(...Object.keys(need).map((id) => Math.floor(m.query('Inventory.Count', id) / need[id]))); },
      // Lo que falta para preparar una: { item: cantidad }
      Missing: (recipe, m) => { const need = m.data('recipes')[recipe].ingredients, out = {}; Object.keys(need).forEach((id) => { const n = need[id] - m.query('Inventory.Count', id); if (n > 0) out[id] = n; }); return out; },
      FreeStations: (recipe, m) => free(m, m.data('recipes')[recipe].station),
      Menu: (a, m) => Object.keys(m.data('recipes')).filter((id) => m.allowed(m.data('recipes')[id]) && m.query('Building.Stations', m.data('recipes')[id].station).length),
    },
    tick(m) {
      m.state.jobs.forEach((j) => { if (j.left > 0 && --j.left === 0) m.emit('Completed', { ref: j.ref, recipe: j.recipe, station: j.station }); });
    },
  });
})();
