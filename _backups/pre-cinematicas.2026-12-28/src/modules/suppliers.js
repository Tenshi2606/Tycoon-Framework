// Suppliers: pedidos al proveedor. Comprar -> esperar -> la caja llega a la puerta -> alguien la guarda en el almacén.
// Reposición automática: con SetRule compra solo cuando quedan menos unidades que el mínimo.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.stat('suppliers.discount', 'percent');
  TF.stat('suppliers.speed', 'percent');
  const get = (m, id) => m.state.boxes.find((b) => b.id === id);
  const drop = (m, id) => { m.state.boxes = m.state.boxes.filter((b) => b.id !== id); };
  const incoming = (m, item) => m.state.boxes.reduce((n, b) => n + (!item || b.item === item ? b.qty : 0), 0);
  const cost = (m, item) => { const d = m.data('items')[item]; return Math.ceil(d.price * d.pack * (m.active('Market') ? m.query('Market.Factor', item) : 1) * (1 - Math.min(0.9, m.bonus('suppliers.discount')))); };
  const canBuy = (m, item) => {
    const def = m.data('items')[item];
    if (!def) return 'ERR_UNKNOWN_DEF';
    if (m.blocked(def)) return m.blocked(def);
    // Lo que está de camino ya tiene su sitio reservado.
    if (m.query('Inventory.Used') + incoming(m) + def.pack > m.query('Inventory.Capacity')) return 'ERR_NO_SPACE';
    return cost(m, item) > m.query('Economy.Cash') ? 'ERR_INSUFFICIENT_FUNDS' : 'OK';
  };
  const buy = (m, item) => {
    const def = m.data('items')[item], id = m.newId();
    m.call('Economy.Debit', { amount: cost(m, item), reason: 'supplies' });
    if (m.active('Market')) m.call('Market.Take', { item, qty: def.pack });
    m.state.boxes.push({ id, item, qty: def.pack, left: m.query('Clock.Ticks', m.cfg.deliverySeconds / Math.max(0.2, 1 + m.bonus('suppliers.speed'))), carried: false });
    m.emit('Bought', { item, qty: def.pack });
    return id;
  };

  TF.module({
    id: 'Suppliers',
    version: 2,
    migrations: { 2: () => ({ boxes: [], rules: {} }) },
    requires: ['Economy', 'Inventory', 'Clock'],
    optional: ['Market'],
    defaults: { deliverySeconds: 5, rules: {} }, // rules: { item: mínimo } al empezar
    state: (m) => ({ boxes: [], rules: Object.assign({}, m.cfg.rules) }), // boxes: { id, item, qty, left, carried }   left 0 = ya llegó
    restored(m) {
      m.state.boxes = m.state.boxes.filter((b) => m.data('items')[b.item]);
      Object.keys(m.state.rules).forEach((id) => { if (!m.data('items')[id]) delete m.state.rules[id]; });
    },
    commands: {
      Buy({ item }, m) { const code = canBuy(m, item); return code === 'OK' ? m.ok(buy(m, item)) : m.fail(code); },
      SetRule({ item, min }, m) {
        if (!m.data('items')[item]) return m.fail('ERR_UNKNOWN_DEF');
        if (min > 0) m.state.rules[item] = min; else delete m.state.rules[item];
        return m.ok();
      },
      PickUp({ id }, m) {
        const b = get(m, id);
        if (!b || b.left > 0 || b.carried) return m.fail('ERR_WRONG_STATUS');
        b.carried = true;
        return m.ok();
      },
      Store({ id }, m) {
        const b = get(m, id);
        if (!b) return m.fail('ERR_UNKNOWN_ID');
        if (b.left > 0) return m.fail('ERR_WRONG_STATUS');
        const r = m.call('Inventory.Add', { item: b.item, qty: b.qty });
        if (!r.ok) { b.carried = false; return r; }
        drop(m, id);
        m.emit('Stored', { item: b.item, qty: b.qty });
        return m.ok();
      },
    },
    queries: {
      Boxes: (a, m) => m.state.boxes,
      Incoming: (item, m) => incoming(m, item),
      Rule: (item, m) => m.state.rules[item] || 0,
      Cost: (item, m) => cost(m, item),
      CanBuy: (item, m) => canBuy(m, item),
    },
    tick(m) {
      m.state.boxes.forEach((b) => { if (b.left > 0 && --b.left === 0) m.emit('Arrived', { id: b.id, item: b.item, qty: b.qty }); });
      Object.keys(m.state.rules).forEach((item) => {
        if (m.query('Inventory.Count', item) + incoming(m, item) < m.state.rules[item] && canBuy(m, item) === 'OK') buy(m, item);
      });
    },
  });
})();
