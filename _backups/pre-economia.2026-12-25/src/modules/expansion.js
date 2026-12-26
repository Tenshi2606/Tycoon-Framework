// Expansion: compra de terreno para agrandar el local. Una ampliación nueva es una entrada en "areas".
//   outdoor: al aire libre; con mal tiempo nadie se sienta allí.
//   rect: [x, y, ancho, alto] en celdas, pegado al terreno que ya hay. needs: ampliación que hay que tener antes.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('areas', { rect: 'rect', price: 'number', needs: 'ref:areas?', outdoor: 'boolean?' }, 'none');
  const canBuy = (m, id) => {
    const def = m.data('areas')[id];
    if (!def) return 'ERR_UNKNOWN_DEF';
    if (m.state.owned.indexOf(id) >= 0) return 'ERR_WRONG_STATUS';
    if (def.needs && m.state.owned.indexOf(def.needs) < 0) return 'ERR_NEEDS_AREA';
    if (m.blocked(def)) return m.blocked(def);
    return def.price > m.query('Economy.Cash') ? 'ERR_INSUFFICIENT_FUNDS' : 'OK';
  };
  TF.module({
    id: 'Expansion',
    requires: ['World', 'Economy'],
    state: () => ({ owned: [] }),
    commands: {
      Buy({ id }, m) {
        const code = canBuy(m, id), def = m.data('areas')[id];
        if (code !== 'OK') return m.fail(code);
        m.call('Economy.Debit', { amount: def.price, reason: 'expansion' });
        m.call('World.AddArea', { rect: def.rect });
        m.state.owned.push(id);
        m.emit('Bought', { id });
        return m.ok();
      },
    },
    queries: {
      Owned: (id, m) => m.state.owned.indexOf(id) >= 0,
      ForSale: (a, m) => Object.keys(m.data('areas')).filter((id) => m.state.owned.indexOf(id) < 0),
      CanBuy: (id, m) => canBuy(m, id),
      Outdoor: ([x, y], m) => m.state.owned.some((id) => { const d = m.data('areas')[id]; return d && d.outdoor && x >= d.rect[0] && y >= d.rect[1] && x < d.rect[0] + d.rect[2] && y < d.rect[1] + d.rect[3]; }),
    },
  });
})();
