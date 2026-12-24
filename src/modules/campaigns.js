// Campaigns: publicidad y promociones que se pagan y duran unos días. Una campaña nueva es una entrada en "campaigns".
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('campaigns', { price: 'number', days: 'number', effects: 'effects' }, 'none');
  const canStart = (m, id) => {
    const def = m.data('campaigns')[id];
    if (!def) return 'ERR_UNKNOWN_DEF';
    if (m.query('Boosts.Has', id)) return 'ERR_RUNNING';
    return m.blocked(def) || (def.price > m.query('Economy.Cash') ? 'ERR_INSUFFICIENT_FUNDS' : 'OK');
  };
  TF.module({
    id: 'Campaigns',
    requires: ['Economy', 'Boosts'],
    commands: {
      Start({ id }, m) {
        const code = canStart(m, id), def = m.data('campaigns')[id];
        if (code !== 'OK') return m.fail(code);
        m.call('Economy.Debit', { amount: def.price, reason: 'marketing' });
        m.call('Boosts.Add', { source: id, effects: def.effects, days: def.days });
        m.emit('Started', { id });
        return m.ok();
      },
    },
    queries: { CanStart: (id, m) => canStart(m, id) },
  });
})();
