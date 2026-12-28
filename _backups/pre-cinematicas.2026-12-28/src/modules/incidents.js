// Incidents: sucesos al azar durante la jornada que piden una decisión. Un suceso nuevo es una entrada en "incidents".
//   { weight, options: [{ id, cash, reputation, xp, effects, days }] }
//   Textos: "<id>" (título), "<id>.text" y "<id>.<opción>". Al menos una opción no cuesta dinero (lo comprueba el validador).
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('incidents', { weight: 'number', options: 'options' }, 'none');
  TF.module({
    id: 'Incidents',
    requires: ['Clock', 'Economy'],
    optional: ['Boosts', 'Customers', 'Progression'],
    defaults: { chance: 0.5, seconds: [15, 90], firstDay: 2 }, // chance: probabilidad por jornada; seconds: cuándo aparece desde que se abre
    state: () => ({ wait: 0, pending: '', last: '' }),
    restored(m) { if (!m.data('incidents')[m.state.pending]) m.state.pending = ''; },
    on: {
      'Business.Opened'({ day }, m) {
        const [a, b] = m.cfg.seconds;
        m.state.wait = day >= m.cfg.firstDay && m.random() < m.cfg.chance ? m.query('Clock.Ticks', a + m.random() * (b - a)) : 0;
      },
      'Business.Closing'(d, m) { m.state.wait = 0; },
    },
    commands: {
      Choose({ option }, m) {
        const id = m.state.pending, o = id && m.data('incidents')[id].options.find((q) => q.id === option);
        if (!o) return m.fail('ERR_UNKNOWN_ID');
        if (o.cash < 0) { const paid = m.call('Economy.Debit', { amount: -o.cash, reason: 'incident' }); if (!paid.ok) return paid; }
        if (o.cash > 0) m.call('Economy.Credit', { amount: o.cash, reason: 'incident' });
        if (o.reputation && m.active('Customers')) m.call('Customers.AddReputation', { amount: o.reputation });
        if (o.xp && m.active('Progression')) m.call('Progression.AddXp', { amount: o.xp });
        if (o.effects && m.active('Boosts')) m.call('Boosts.Add', { source: id, effects: o.effects, days: o.days || 1 });
        m.state.pending = '';
        m.emit('Resolved', { id, option });
        return m.ok();
      },
    },
    queries: { Pending: (a, m) => m.state.pending },
    tick(m) {
      if (!m.state.wait || --m.state.wait) return;
      const defs = m.data('incidents'), ids = Object.keys(defs).filter((id) => m.allowed(defs[id]) && id !== m.state.last);
      if (!ids.length || m.state.pending) return;
      let n = m.random() * ids.reduce((s, id) => s + defs[id].weight, 0);
      m.state.pending = m.state.last = ids.find((id) => (n -= defs[id].weight) < 0) || ids[0];
      m.emit('Happened', { id: m.state.pending });
    },
  });
})();
