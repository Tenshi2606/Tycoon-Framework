// Rivals: otros negocios que se reparten la clientela contigo. Tienen calidad, precio y caja, y cada día deciden con esos números.
//   rivals: { quality, price, cash, from, income }   from: día en que abre. income: lo que deja al día si lo compras.
//   Si pierden clientes bajan el precio, lanzan una oferta o mejoran; si van bien, lo suben; sin dinero cierran y vuelven más tarde.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('rivals', { quality: 'number', price: 'number', cash: 'number', from: 'number?', income: 'number?' }, 'none');
  const fresh = (d, id) => ({ id, quality: d.quality, price: d.price, cash: d.cash, promo: 0, wait: Math.max(0, (d.from || 1) - 1), owned: false });
  const isOpen = (r) => !r.wait && !r.owned;
  const priceOf = (m, r) => r.price * (r.promo ? 1 - m.cfg.promo : 1);
  const appeal = (quality, price) => Math.pow(Math.max(5, quality), 1.2) * Math.pow(Math.max(0.3, price), -1.5);
  // Precio medio de tu carta: 1 = lo recomendado
  const myPrice = (m) => {
    const list = m.active('Menu') ? m.query('Menu.List') : [];
    return list.length ? list.reduce((n, id) => n + 1 / m.query('Menu.Value', id), 0) / list.length : 1;
  };
  const myQuality = (m) => m.query('Customers.Reputation') * 0.7 + Math.min(20, m.active('Building') ? m.query('Building.Sum', 'ambience') : 0) * 1.5;
  const share = (m) => {
    const open = m.state.list.filter(isOpen), mine = appeal(myQuality(m), myPrice(m)), all = mine + open.reduce((n, r) => n + appeal(r.quality, priceOf(m, r)), 0);
    return { mine: mine / all, of: (r) => (isOpen(r) ? appeal(r.quality, priceOf(m, r)) / all : 0), n: open.length + 1 };
  };
  const refresh = (m) => {
    const s = share(m), [low, high] = m.cfg.limits;
    m.state.hour = Math.floor(m.query('Clock.Minute') / 60);
    m.state.rate = Math.round(Math.max(low, Math.min(high, (s.mine * s.n - 1) * m.cfg.weight)) * 100) / 100;
    apply(m);
  };
  const apply = (m) => m.setBonus({ 'customers.rate': m.state.rate });
  const cost = (m, r) => Math.round(m.cfg.buyout + r.quality * 12 + Math.max(0, r.cash));
  const act = (m, r) => {
    const d = m.data('rivals')[r.id];
    if (r.owned) return;
    if (r.wait) { if (--r.wait === 0) m.emit('Opened', { id: r.id }); return; }
    const s = share(m), part = s.of(r), fair = 1 / s.n;
    if (r.promo) r.promo--;
    r.cash += Math.round(part * s.n * m.cfg.sales * priceOf(m, r) - m.cfg.costs * (0.6 + r.quality / 125));
    if (r.cash < 0) { Object.assign(r, fresh(d, r.id), { wait: m.cfg.reopen, quality: r.quality * 0.9 }); m.emit('Closed', { id: r.id }); return; }
    if (part < fair * 0.9) {
      const n = m.random();
      if (n < 0.35 && !r.promo) { r.promo = 2; m.emit('Promo', { id: r.id }); }
      else if (n < 0.7 || r.cash < m.cfg.invest * 2) r.price = Math.max(0.7, r.price - 0.05);
      else { r.cash -= m.cfg.invest; r.quality = Math.min(95, r.quality + 4); }
    } else if (part > fair * 1.1) r.price = Math.min(1.4, r.price + 0.04);
  };
  TF.module({
    id: 'Rivals',
    requires: ['Clock', 'Economy', 'Customers'],
    optional: ['Menu', 'Building'],
    // weight y limits: cuánto cambia tu clientela según tu parte del mercado. sales y costs: ingresos y gastos diarios de un rival medio.
    defaults: { weight: 0.5, limits: [-0.35, 0.5], promo: 0.25, sales: 130, costs: 125, invest: 90, reopen: 4, buyout: 600 },
    state: (m) => ({ list: Object.keys(m.data('rivals')).map((id) => fresh(m.data('rivals')[id], id)), rate: 0, hour: -1 }),
    start: refresh,
    restored(m) {
      const defs = m.data('rivals');
      m.state.list = m.state.list.filter((r) => defs[r.id]);
      Object.keys(defs).forEach((id) => { if (!m.state.list.some((r) => r.id === id)) m.state.list.push(fresh(defs[id], id)); });
      apply(m);
    },
    on: {
      // Los comprados pagan antes de cerrar las cuentas, para que salga en el resumen del día.
      'Business.DayEnding'(d, m) {
        m.state.list.forEach((r) => { const n = m.data('rivals')[r.id].income; if (r.owned && n) m.call('Economy.Credit', { amount: n, reason: 'branches' }); });
      },
      'Business.DayEnded'(d, m) { m.state.list.forEach((r) => act(m, r)); refresh(m); },
    },
    commands: {
      // Comprar un rival: deja de competir y pasa a dar dinero cada día.
      Buy({ id }, m) {
        const r = m.state.list.find((o) => o.id === id);
        if (!r) return m.fail('ERR_UNKNOWN_ID');
        if (!isOpen(r)) return m.fail('ERR_WRONG_STATUS');
        const paid = m.call('Economy.Debit', { amount: cost(m, r), reason: 'branches' });
        if (!paid.ok) return paid;
        r.owned = true;
        refresh(m);
        m.emit('Bought', { id });
        return m.ok();
      },
    },
    queries: {
      // { id, quality, price, share (0 a 1), promo, wait, owned, cost }
      List: (a, m) => { const s = share(m); return m.state.list.map((r) => ({ id: r.id, quality: Math.round(r.quality), price: priceOf(m, r), share: s.of(r), promo: r.promo, wait: r.wait, owned: r.owned, cost: cost(m, r) })); },
      Share: (a, m) => Math.round(share(m).mine * 100),
      Mine: (a, m) => ({ quality: Math.round(myQuality(m)), price: myPrice(m), share: share(m).mine, rate: m.state.rate }),
    },
    tick(m) { if (Math.floor(m.query('Clock.Minute') / 60) !== m.state.hour) refresh(m); },
  });
})();
