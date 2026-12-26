// Finance: gastos fijos y obligaciones. Alquiler según el terreno, luz según los aparatos ("power" de cada mueble) e impuestos sobre el beneficio.
// Lo que no se puede pagar pasa a deuda, que crece con recargo y quita reputación: la caja nunca queda en negativo.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.stat('finance.rent', 'percent');
  TF.stat('finance.power', 'percent');
  const cut = (m, stat) => Math.max(0.2, 1 + m.bonus(stat));
  const rent = (m) => Math.round((m.cfg.rent + m.cfg.perCell * (m.active('World') ? m.query('World.Rects').reduce((n, r) => n + r[2] * r[3], 0) : 0)) * cut(m, 'finance.rent'));
  const power = (m) => Math.round((m.active('Building') ? m.query('Building.Sum', 'power') : 0) * m.cfg.powerPrice * cut(m, 'finance.power'));
  const tax = (m) => Math.max(0, Math.round(m.state.profit * m.cfg.tax));
  const pay = (m, amount, reason) => {
    const paid = Math.min(amount, Math.max(0, Math.floor(m.query('Economy.Cash'))));
    if (paid) m.call('Economy.Debit', { amount: paid, reason });
    return amount - paid;
  };
  TF.module({
    id: 'Finance',
    requires: ['Economy', 'Clock'],
    optional: ['World', 'Building', 'Customers'],
    // tax: parte del beneficio. taxDays: cada cuántos días se paga. exempt: movimientos que no cuentan como beneficio. late: recargo diario de la deuda.
    defaults: { rent: 20, perCell: 0.1, powerPrice: 1, tax: 0.15, taxDays: 7, late: 0.1, lateReputation: 2, exempt: ['investment', 'loan', 'taxes', 'debt', 'building', 'expansion'] },
    state: () => ({ profit: 0, taxLeft: 0, debt: 0 }),
    start(m) { m.state.taxLeft = m.cfg.taxDays; },
    restored(m) { if (!m.state.taxLeft) m.state.taxLeft = m.cfg.taxDays; },
    on: {
      'Economy.Changed'({ amount, reason }, m) { if (m.cfg.exempt.indexOf(reason) < 0) m.state.profit += amount; },
      'Business.DayEnding'(d, m) {
        // Primero la deuda anterior, con su recargo.
        const before = Math.ceil(m.state.debt * (1 + m.cfg.late));
        let owed = pay(m, before, 'debt') + pay(m, rent(m), 'rent') + pay(m, power(m), 'power');
        if (--m.state.taxLeft <= 0) {
          const due = tax(m);
          owed += pay(m, due, 'taxes');
          Object.assign(m.state, { profit: 0, taxLeft: m.cfg.taxDays });
          if (due) m.emit('Taxed', { amount: due });
        }
        m.state.debt = owed;
        if (!owed) return;
        if (m.active('Customers')) m.call('Customers.AddReputation', { amount: -m.cfg.lateReputation });
        m.emit('Late', { amount: owed });
      },
    },
    queries: {
      Rent: (a, m) => rent(m),
      Power: (a, m) => power(m),
      Tax: (a, m) => ({ amount: tax(m), days: m.state.taxLeft }), // lo que se pagaría hoy y cuándo toca
      Debt: (a, m) => m.state.debt,
    },
  });
})();
