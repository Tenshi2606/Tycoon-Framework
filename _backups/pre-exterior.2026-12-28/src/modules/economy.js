// Economy: dinero del negocio. Quien quiera un desglose escucha Economy.Changed.
(function () {
  'use strict';
  const valid = (n) => typeof n === 'number' && isFinite(n) && n >= 0;
  gdjs.TF.module({
    id: 'Economy',
    defaults: { startingCash: 0 },
    state: (m) => ({ cash: m.cfg.startingCash }),
    commands: {
      Credit({ amount, reason }, m) {
        if (!valid(amount)) return m.fail('ERR_INVALID_ARGUMENT');
        m.state.cash += amount;
        m.emit('Changed', { amount, reason });
        return m.ok(m.state.cash);
      },
      Debit({ amount, reason }, m) {
        if (!valid(amount)) return m.fail('ERR_INVALID_ARGUMENT');
        if (amount > m.state.cash) return m.fail('ERR_INSUFFICIENT_FUNDS');
        m.state.cash -= amount;
        m.emit('Changed', { amount: -amount, reason });
        return m.ok(m.state.cash);
      },
    },
    queries: { Cash: (a, m) => m.state.cash },
  });
})();
