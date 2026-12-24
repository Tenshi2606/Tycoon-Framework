// Orders: ciclo de un pedido. pending -> preparing -> ready -> (servido o cancelado: desaparece)
(function () {
  'use strict';
  const TF = gdjs.TF;
  const get = (m, id) => m.state.orders.find((o) => o.id === id);
  const drop = (m, id) => { m.state.orders = m.state.orders.filter((o) => o.id !== id); m.call('Production.Clear', { ref: id }); };

  TF.module({
    id: 'Orders',
    requires: ['Production'],
    state: () => ({ orders: [] }), // { id, client, recipe, status }
    restored(m) { m.state.orders = m.state.orders.filter((o) => m.data('recipes')[o.recipe]); },
    on: {
      'Production.Completed'({ ref }, m) {
        const o = get(m, ref);
        if (o) { o.status = 'ready'; m.emit('Ready', { id: o.id }); }
      },
    },
    commands: {
      Create({ client, recipe }, m) {
        if (!m.data('recipes')[recipe]) return m.fail('ERR_UNKNOWN_DEF');
        const id = m.newId();
        m.state.orders.push({ id, client, recipe, status: 'pending' });
        m.emit('Created', { id, client, recipe });
        return m.ok(id);
      },
      Prepare({ id }, m) {
        const o = get(m, id);
        if (!o) return m.fail('ERR_UNKNOWN_ID');
        if (o.status !== 'pending') return m.fail('ERR_WRONG_STATUS');
        const r = m.call('Production.Start', { recipe: o.recipe, ref: id });
        if (r.ok) o.status = 'preparing';
        return r;
      },
      Serve({ id }, m) {
        const o = get(m, id);
        if (!o) return m.fail('ERR_UNKNOWN_ID');
        if (o.status !== 'ready') return m.fail('ERR_WRONG_STATUS');
        drop(m, id);
        m.emit('Served', { id, client: o.client, recipe: o.recipe });
        return m.ok();
      },
      Cancel({ id }, m) {
        const o = get(m, id);
        if (!o) return m.fail('ERR_UNKNOWN_ID');
        drop(m, id);
        m.emit('Cancelled', { id, client: o.client, recipe: o.recipe });
        return m.ok();
      },
    },
    queries: { List: (a, m) => m.state.orders, Get: (id, m) => get(m, id) || null },
  });
})();
