// Inventory: existencias por producto, con un tope total que amplían los muebles con "storage".
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('items', { price: 'number', pack: 'number', supply: 'number?', spoils: 'number?' });
  // price por unidad; pack = unidades por compra; supply: lo que hay en el mercado (Market); spoils: parte que se estropea cada día
  TF.stat('inventory.spoil', 'percent');
  const used = (m) => Object.values(m.state.stock).reduce((a, b) => a + b, 0);
  TF.stat('inventory.capacity', 'number');
  const capacity = (m) => m.cfg.capacity + m.bonus('inventory.capacity') + (m.active('Building') ? m.query('Building.Sum', 'storage') : 0);
  const has = (m, items) => Object.keys(items).every((id) => (m.state.stock[id] || 0) >= items[id]);

  TF.module({
    id: 'Inventory',
    optional: ['Building'],
    defaults: { capacity: 50, start: {} },
    state: (m) => ({ stock: Object.assign({}, m.cfg.start) }),
    restored(m) {
      Object.keys(m.state.stock).forEach((id) => {
        if (m.data('items')[id]) return;
        m.warn('Se quita ' + id + ' de la partida: ya no existe');
        delete m.state.stock[id];
      });
    },
    on: {
      'Business.DayEnded'(d, m) {
        Object.keys(m.state.stock).forEach((item) => {
          const qty = Math.floor(m.state.stock[item] * (m.data('items')[item].spoils || 0) * Math.max(0, 1 + m.bonus('inventory.spoil')));
          if (!qty) return;
          m.state.stock[item] -= qty;
          m.emit('Spoiled', { item, qty });
        });
      },
    },
    commands: {
      Add({ item, qty }, m) {
        if (!m.data('items')[item]) return m.fail('ERR_UNKNOWN_DEF');
        if (!(qty > 0)) return m.fail('ERR_INVALID_ARGUMENT');
        if (used(m) + qty > capacity(m)) return m.fail('ERR_NO_SPACE');
        m.state.stock[item] = (m.state.stock[item] || 0) + qty;
        return m.ok(m.state.stock[item]);
      },
      // Todo o nada: { items: { id: cantidad } }
      Remove({ items }, m) {
        if (!has(m, items)) return m.fail('ERR_NO_STOCK');
        Object.keys(items).forEach((id) => { m.state.stock[id] -= items[id]; });
        return m.ok();
      },
    },
    queries: {
      Count: (item, m) => m.state.stock[item] || 0,
      Has: (items, m) => has(m, items),
      Used: (a, m) => used(m),
      Capacity: (a, m) => capacity(m),
    },
  });
})();
