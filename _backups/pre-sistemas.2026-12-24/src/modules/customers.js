// Customers: llegan, se sientan, piden, esperan, consumen, pagan y se van. Un tipo nuevo es una entrada en "customers".
//   state de cada uno: arriving -> choosing -> waiting -> consuming -> leaving
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('customers', {
    weight: 'number', patience: 'number', consume: 'number', tip: 'number', likes: 'amounts:recipes?', // tiempos en segundos
  });
  const get = (m, id) => m.state.list.find((c) => c.id === id);
  // Elige una clave de { id: peso }
  const pick = (m, weights) => {
    const ids = Object.keys(weights);
    let n = m.random() * ids.reduce((s, id) => s + weights[id], 0);
    return ids.find((id) => (n -= weights[id]) < 0) || ids[ids.length - 1];
  };
  const leave = (m, c, reason) => {
    if (reason !== 'paid') c.satisfaction = 0;
    if (c.order) { const id = c.order; c.order = 0; m.call('Orders.Cancel', { id }); }
    c.status = 'leaving';
    c.seat = null;
    m.state.reputation += (c.satisfaction - m.state.reputation) * m.cfg.reputationWeight;
    m.emit('Finished', { id: c.id, type: c.type, reason, satisfaction: c.satisfaction });
    const [x, y] = m.query('World.Door');
    if (!m.call('Agents.MoveTo', { id: c.id, x, y }).ok) remove(m, c.id);
  };
  const remove = (m, id) => { m.state.list = m.state.list.filter((c) => c.id !== id); m.call('Agents.Remove', { id }); };
  const spawn = (m) => {
    const taken = m.state.list.filter((c) => c.seat).map((c) => c.seat.x + ',' + c.seat.y);
    const free = m.query('Building.Seats').filter((s) => taken.indexOf(s.x + ',' + s.y) < 0);
    if (!free.length) return;
    const defs = m.data('customers'), weights = {};
    Object.keys(defs).forEach((id) => { weights[id] = defs[id].weight; });
    const type = pick(m, weights), seat = free[Math.floor(m.random() * free.length)], [x, y] = m.query('World.Door');
    const id = m.call('Agents.Spawn', { look: type, x, y }).value;
    m.state.list.push({ id, type, status: 'arriving', seat, left: 0, total: 0, order: 0, recipe: '', satisfaction: 0 });
    m.call('Agents.MoveTo', { id, x: seat.x, y: seat.y });
    m.emit('Arrived', { id, type });
  };
  const wait = (m, c, seconds) => { c.left = c.total = m.query('Clock.Ticks', seconds); };

  TF.module({
    id: 'Customers',
    requires: ['Clock', 'World', 'Building', 'Agents', 'Production', 'Orders', 'Economy'],
    defaults: { spawnSeconds: 8, chooseSeconds: 2, startReputation: 50, reputationWeight: 0.08, ambienceMax: 20 },
    state: (m) => ({ list: [], open: false, spawnLeft: 0, reputation: m.cfg.startReputation }),
    restored(m) {
      m.state.list.filter((c) => !m.data('customers')[c.type]).forEach((c) => {
        if (c.order) m.call('Orders.Cancel', { id: c.order });
        remove(m, c.id);
      });
      m.state.list.forEach((c) => { if (c.order && !m.query('Orders.Get', c.order)) { c.order = 0; leave(m, c, 'cancelled'); } });
    },
    on: {
      'Orders.Cancelled'({ client }, m) {
        const c = get(m, client);
        if (c && c.status === 'waiting') { c.order = 0; leave(m, c, 'cancelled'); }
      },
      'Agents.Arrived'({ id }, m) {
        const c = get(m, id);
        if (!c) return;
        if (c.status === 'leaving') remove(m, id);
        else if (c.status === 'arriving') { c.status = 'choosing'; wait(m, c, m.cfg.chooseSeconds); }
      },
      'Orders.Served'({ client }, m) {
        const c = get(m, client);
        if (!c || c.status !== 'waiting') return;
        const ambience = Math.min(m.cfg.ambienceMax, m.query('Building.Sum', 'ambience'));
        c.satisfaction = Math.min(100, Math.round(100 * (c.left / c.total) * 0.7 + 30 + ambience));
        c.order = 0;
        c.status = 'consuming';
        wait(m, c, m.data('customers')[c.type].consume);
      },
    },
    commands: {
      SetOpen({ open }, m) { m.state.open = !!open; m.state.spawnLeft = 1; return m.ok(); },
    },
    queries: {
      List: (a, m) => m.state.list,
      Count: (a, m) => m.state.list.length,
      Reputation: (a, m) => Math.round(m.state.reputation),
    },
    tick(m) {
      if (m.state.open && --m.state.spawnLeft <= 0) {
        spawn(m);
        // Con reputación 0 llegan a la mitad de ritmo; con 100, a ritmo y medio.
        m.state.spawnLeft = m.query('Clock.Ticks', (m.cfg.spawnSeconds * (0.6 + 0.8 * m.random())) / (0.5 + m.state.reputation / 100));
      }
      m.state.list.slice().forEach((c) => {
        if (c.status === 'arriving' || c.status === 'leaving' || --c.left > 0) return;
        const def = m.data('customers')[c.type];
        if (c.status === 'choosing') {
          const menu = m.query('Production.Menu');
          if (!menu.length) { leave(m, c, 'no_menu'); return; }
          const weights = {};
          menu.forEach((id) => { weights[id] = 1 + ((def.likes || {})[id] || 0); });
          c.recipe = pick(m, weights);
          c.order = m.call('Orders.Create', { client: c.id, recipe: c.recipe }).value;
          c.status = 'waiting';
          wait(m, c, def.patience);
        } else if (c.status === 'waiting') leave(m, c, 'impatient');
        else {
          const price = m.data('recipes')[c.recipe].price;
          m.call('Economy.Credit', { amount: price + Math.round((price * def.tip * c.satisfaction) / 100), reason: 'sales' });
          leave(m, c, 'paid');
        }
      });
    },
  });
})();
