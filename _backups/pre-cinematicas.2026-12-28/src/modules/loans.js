// Loans: préstamos, uno a la vez. Cada jornada se paga una cuota; si no alcanza el dinero, lo que falta crece con un recargo.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('loans', { amount: 'number', interest: 'number', days: 'number' }, 'none');
  const total = (d) => Math.round(d.amount * (1 + d.interest));
  const pay = (m, amount) => {
    if (amount > 0) m.call('Economy.Debit', { amount, reason: 'loan' });
    m.state.left -= amount;
    if (m.state.left <= 0) { m.emit('Repaid', { id: m.state.id }); Object.assign(m.state, { id: '', left: 0, daily: 0 }); }
  };
  const can = (m, id) => {
    const def = m.data('loans')[id];
    if (!def) return 'ERR_UNKNOWN_DEF';
    return m.state.id ? 'ERR_RUNNING' : m.blocked(def) || 'OK';
  };
  TF.module({
    id: 'Loans',
    requires: ['Economy'],
    defaults: { late: 0.1 }, // recargo sobre lo que no se pudo pagar
    state: () => ({ id: '', left: 0, daily: 0 }),
    on: {
      'Business.DayEnding'(d, m) {
        if (!m.state.id) return;
        const due = Math.min(m.state.daily, m.state.left), paid = Math.min(due, Math.floor(m.query('Economy.Cash')));
        if (paid < due) { m.state.left += Math.ceil((due - paid) * m.cfg.late); m.emit('Late', { amount: due - paid }); }
        pay(m, paid);
      },
    },
    commands: {
      Take({ id }, m) {
        const code = can(m, id), def = m.data('loans')[id];
        if (code !== 'OK') return m.fail(code);
        Object.assign(m.state, { id, left: total(def), daily: Math.ceil(total(def) / def.days) });
        m.call('Economy.Credit', { amount: def.amount, reason: 'loan' });
        return m.ok();
      },
      Repay(a, m) {
        if (!m.state.id) return m.fail('ERR_WRONG_STATUS');
        if (m.state.left > m.query('Economy.Cash')) return m.fail('ERR_INSUFFICIENT_FUNDS');
        pay(m, m.state.left);
        return m.ok();
      },
    },
    queries: { Current: (a, m) => m.state, CanTake: (id, m) => can(m, id) },
  });
})();
