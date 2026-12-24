// Contracts: encargos con plazo. Cada día hay ofertas nuevas; se aceptan, se cumplen contando eventos y se cobran.
//   { event, match, field, count, days, cash, xp, reputation, penalty }   event, match y field funcionan igual que en los objetivos.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('contracts', { event: 'string', match: 'object?', field: 'string?', count: 'number', days: 'number', cash: 'number', xp: 'number?', reputation: 'number?', penalty: 'number?' }, 'none');
  const possible = (m, id) => {
    const d = m.data('contracts')[id], recipe = d.match && d.match.recipe;
    return m.allowed(d) && !(recipe && m.active('Production') && m.query('Production.Menu').indexOf(recipe) < 0) && !m.state.active.some((c) => c.id === id);
  };
  const offer = (m) => {
    const ids = Object.keys(m.data('contracts')).filter((id) => possible(m, id));
    m.state.offers = [];
    while (ids.length && m.state.offers.length < m.cfg.offers) m.state.offers.push(ids.splice(Math.floor(m.random() * ids.length), 1)[0]);
  };
  const reputation = (m, amount) => { if (amount && m.active('Customers')) m.call('Customers.AddReputation', { amount }); };
  TF.module({
    id: 'Contracts',
    requires: ['Economy'],
    optional: ['Production', 'Customers', 'Progression'],
    defaults: { offers: 3, max: 2 },
    state: () => ({ offers: [], active: [] }), // active: { id, value, days }
    start: offer,
    restored(m) {
      m.state.offers = m.state.offers.filter((id) => m.data('contracts')[id]);
      m.state.active = m.state.active.filter((c) => m.data('contracts')[c.id]);
    },
    on: {
      '*'(data, m, type) {
        m.state.active.slice().forEach((c) => {
          const d = m.data('contracts')[c.id], match = d.match || {};
          if (d.event !== type || Object.keys(match).some((k) => data[k] !== match[k])) return;
          c.value += d.field ? Math.max(0, data[d.field]) : 1;
          if (c.value < d.count) return;
          m.state.active = m.state.active.filter((o) => o !== c);
          m.call('Economy.Credit', { amount: d.cash, reason: 'contracts' });
          if (d.xp && m.active('Progression')) m.call('Progression.AddXp', { amount: d.xp });
          reputation(m, d.reputation);
          m.emit('Completed', { id: c.id });
        });
      },
      'Business.DayEnded'(e, m) {
        m.state.active = m.state.active.filter((c) => {
          if (--c.days > 0) return true;
          reputation(m, -(m.data('contracts')[c.id].penalty || 0));
          m.emit('Failed', { id: c.id });
          return false;
        });
        offer(m);
      },
    },
    commands: {
      Accept({ id }, m) {
        const at = m.state.offers.indexOf(id);
        if (at < 0) return m.fail('ERR_UNKNOWN_ID');
        if (m.state.active.length >= m.cfg.max) return m.fail('ERR_TOO_MANY');
        m.state.offers.splice(at, 1);
        m.state.active.push({ id, value: 0, days: m.data('contracts')[id].days });
        return m.ok();
      },
    },
    queries: { Offers: (a, m) => m.state.offers, Active: (a, m) => m.state.active },
  });
})();
