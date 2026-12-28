// Boosts: efectos que duran unos días. Los usan las campañas y los sucesos; cualquier módulo puede añadir los suyos.
(function () {
  'use strict';
  const apply = (m) => {
    const total = {};
    m.state.list.forEach((b) => Object.keys(b.effects).forEach((s) => { total[s] = (total[s] || 0) + b.effects[s]; }));
    m.setBonus(total);
  };
  gdjs.TF.module({
    id: 'Boosts',
    state: () => ({ list: [] }), // { source, effects, days }   source: id cuyo nombre se muestra
    restored(m) {
      m.state.list.forEach((b) => Object.keys(b.effects).forEach((s) => { if (!gdjs.TF.stats[s]) delete b.effects[s]; }));
      apply(m);
    },
    on: {
      'Business.DayEnded'(d, m) {
        m.state.list.forEach((b) => { if (--b.days <= 0) m.emit('Ended', { source: b.source }); });
        m.state.list = m.state.list.filter((b) => b.days > 0);
        apply(m);
      },
    },
    commands: {
      // days: jornadas que dura, contando la actual
      Add({ source, effects, days }, m) { m.state.list.push({ source, effects: Object.assign({}, effects), days }); apply(m); return m.ok(); },
    },
    queries: { List: (a, m) => m.state.list, Has: (source, m) => m.state.list.some((b) => b.source === source) },
  });
})();
