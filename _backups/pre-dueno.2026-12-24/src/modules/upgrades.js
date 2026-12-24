// Upgrades: mejoras permanentes que se compran por niveles. Una mejora nueva es una entrada en "upgrades".
//   effects: lo que suma cada nivel a los valores registrados con TF.stat. growth: cuánto se encarece cada nivel.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('upgrades', { price: 'number', max: 'number', growth: 'number?', effects: 'effects', level: 'number?' });
  const owned = (m, id) => m.state.levels[id] || 0;
  const cost = (m, id) => { const d = m.data('upgrades')[id]; return Math.round(d.price * Math.pow(d.growth || 1, owned(m, id))); };
  const canBuy = (m, id) => {
    const def = m.data('upgrades')[id];
    if (!def) return 'ERR_UNKNOWN_DEF';
    if (owned(m, id) >= def.max) return 'ERR_MAX_LEVEL';
    if (!m.allowed(def)) return 'ERR_LEVEL';
    return cost(m, id) > m.query('Economy.Cash') ? 'ERR_INSUFFICIENT_FUNDS' : 'OK';
  };
  const apply = (m) => {
    const total = {}, defs = m.data('upgrades');
    Object.keys(m.state.levels).filter((id) => defs[id]).forEach((id) => Object.keys(defs[id].effects).forEach((s) => {
      total[s] = (total[s] || 0) + defs[id].effects[s] * owned(m, id);
    }));
    m.setBonus(total);
  };
  TF.module({
    id: 'Upgrades',
    requires: ['Economy'],
    state: () => ({ levels: {} }),
    start: apply,
    restored: apply,
    commands: {
      Buy({ id }, m) {
        const code = canBuy(m, id);
        if (code !== 'OK') return m.fail(code);
        m.call('Economy.Debit', { amount: cost(m, id), reason: 'upgrades' });
        m.state.levels[id] = owned(m, id) + 1;
        apply(m);
        m.emit('Bought', { id });
        return m.ok(m.state.levels[id]);
      },
    },
    queries: { Level: (id, m) => owned(m, id), Cost: (id, m) => cost(m, id), CanBuy: (id, m) => canBuy(m, id) },
  });
})();
