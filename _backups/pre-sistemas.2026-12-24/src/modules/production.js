// Production: prepara recetas en estaciones. Cada estación hace un trabajo a la vez y lo guarda hasta que se recoge.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('recipes', { station: 'string', seconds: 'number', ingredients: 'amounts:items', price: 'number' });
  const freeStation = (m, type) => m.query('Building.Stations', type).find((s) => !m.state.jobs.some((j) => j.station === s.id));
  const canStart = (m, recipe) => {
    const def = m.data('recipes')[recipe];
    if (!def) return 'ERR_UNKNOWN_DEF';
    if (!m.query('Building.Stations', def.station).length) return 'ERR_NO_STATION';
    if (!m.query('Inventory.Has', def.ingredients)) return 'ERR_NO_STOCK';
    return freeStation(m, def.station) ? 'OK' : 'ERR_STATION_BUSY';
  };

  TF.module({
    id: 'Production',
    requires: ['Clock', 'Building', 'Inventory'],
    state: () => ({ jobs: [] }), // { ref, recipe, station, left, total }
    restored(m) { m.state.jobs = m.state.jobs.filter((j) => m.data('recipes')[j.recipe]); },
    commands: {
      // ref: identificador de quien lo pide (por ejemplo, un pedido)
      Start({ recipe, ref }, m) {
        const code = canStart(m, recipe);
        if (code !== 'OK') return m.fail(code);
        const def = m.data('recipes')[recipe], total = m.query('Clock.Ticks', def.seconds);
        const station = freeStation(m, def.station).id;
        m.call('Inventory.Remove', { items: def.ingredients });
        m.state.jobs.push({ ref, recipe, station, left: total, total });
        return m.ok(station);
      },
      // Libera la estación: al recoger lo terminado o al tirar lo que ya nadie quiere.
      Clear({ ref }, m) { m.state.jobs = m.state.jobs.filter((j) => j.ref !== ref); return m.ok(); },
    },
    queries: {
      Jobs: (a, m) => m.state.jobs,
      CanStart: (recipe, m) => canStart(m, recipe),
      Menu: (a, m) => Object.keys(m.data('recipes')).filter((id) => m.query('Building.Stations', m.data('recipes')[id].station).length),
    },
    tick(m) {
      m.state.jobs.forEach((j) => { if (j.left > 0 && --j.left === 0) m.emit('Completed', { ref: j.ref, recipe: j.recipe }); });
    },
  });
})();
