// Suppliers: compra de productos por lotes. La entrega es inmediata.
(function () {
  'use strict';
  gdjs.TF.module({
    id: 'Suppliers',
    requires: ['Economy', 'Inventory'],
    commands: {
      Buy({ item }, m) {
        const def = m.data('items')[item];
        if (!def) return m.fail('ERR_UNKNOWN_DEF');
        const cost = def.price * def.pack;
        if (cost > m.query('Economy.Cash')) return m.fail('ERR_INSUFFICIENT_FUNDS');
        const r = m.call('Inventory.Add', { item, qty: def.pack });
        if (!r.ok) return r;
        m.call('Economy.Debit', { amount: cost, reason: 'supplies' });
        m.emit('Bought', { item, qty: def.pack });
        return m.ok();
      },
    },
  });
})();
