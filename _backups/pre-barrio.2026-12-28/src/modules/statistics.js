// Statistics: resumen de cada jornada. Solo escucha eventos: quitarlo del perfil no afecta a nadie.
(function () {
  'use strict';
  const empty = () => ({ income: {}, expenses: {}, served: {}, happy: 0, lost: 0, satisfaction: 0 });
  const add = (map, key, n) => { map[key] = (map[key] || 0) + n; };
  gdjs.TF.module({
    id: 'Statistics',
    defaults: { keepDays: 14 },
    state: () => ({ today: empty(), history: [] }), // satisfaction = suma; la media se calcula al cerrar el día
    on: {
      'Economy.Changed'({ amount, reason }, m) { add(amount < 0 ? m.state.today.expenses : m.state.today.income, reason, Math.abs(amount)); },
      'Orders.Served'({ recipe }, m) { add(m.state.today.served, recipe, 1); },
      'Customers.Finished'({ reason, satisfaction }, m) {
        const t = m.state.today;
        if (reason === 'paid') t.happy++; else t.lost++;
        t.satisfaction += satisfaction;
      },
      'Business.DayEnded'({ day }, m) {
        const t = m.state.today, people = t.happy + t.lost;
        m.state.history.push(Object.assign(t, { day, satisfaction: people ? Math.round(t.satisfaction / people) : 0 }));
        if (m.state.history.length > m.cfg.keepDays) m.state.history.shift();
        m.state.today = empty();
        m.emit('DayReady', { day });
      },
    },
    queries: { Today: (a, m) => m.state.today, History: (a, m) => m.state.history },
  });
})();
