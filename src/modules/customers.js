// Customers: llegan, se sientan, piden, esperan, consumen, pagan y se van. Un tipo nuevo es una entrada en "customers".
//   state de cada uno: arriving -> choosing -> waiting -> consuming -> leaving
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('customers', {
    weight: 'number', patience: 'number', consume: 'number', tip: 'number', likes: 'amounts:recipes?', budget: 'number?', // budget: 1 = paga lo recomendado; más = le importa menos el precio. tiempos en segundos
  }, 'walk');
  TF.stat('customers.rate', 'percent');
  TF.stat('customers.patience', 'percent');
  TF.stat('customers.budget', 'percent');
  TF.stat('sales.price', 'percent');
  TF.stat('ambience', 'number');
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
    const seat = c.seat;
    c.status = 'leaving';
    c.seat = null;
    m.state.reputation += (c.satisfaction - m.state.reputation) * m.cfg.reputationWeight;
    m.emit('Finished', { id: c.id, type: c.type, reason, satisfaction: c.satisfaction, seat, recipe: c.recipe, person: c.person });
    if (reason === 'paid') m.emit('Paid', { id: c.id, amount: c.paid });
    else m.emit('Left', { id: c.id, reason });
    const [x, y] = m.query('World.Entry');
    if (!m.call('Agents.MoveTo', { id: c.id, goals: [[x, y]] }).ok) remove(m, c.id);
  };
  const remove = (m, id) => { m.state.list = m.state.list.filter((c) => c.id !== id); m.call('Agents.Remove', { id }); };
  // Solo piden lo que se puede preparar con lo que hay en el almacén.
  const menuOf = (m) => m.query(m.active('Menu') ? 'Menu.List' : 'Production.Menu').filter((id) => m.query('Production.InStock', id));
  // 1 = precio recomendado; menos = caro. Lo que está de moda admite un precio más alto.
  const trend = (m, recipe) => (m.active('Trends') ? m.query('Trends.Factor', recipe) : 1);
  const valueOf = (m, recipe) => (m.active('Menu') ? m.query('Menu.Value', recipe) : 1) * (trend(m, recipe) > 1 ? 1.25 : 1);
  // Con mal día o mala economía el efecto nunca llega a cero.
  const effect = (m, stat) => Math.max(0.2, 1 + m.bonus(stat));
  const weather = (m) => (m.active('Weather') ? m.query('Weather.Def') : null);
  // Con mal tiempo nadie se sienta fuera.
  const usable = (m, s) => !(m.active('Expansion') && weather(m) && weather(m).indoors && m.query('Expansion.Outdoor', [s.x, s.y]));
  const spawn = (m) => {
    const taken = m.state.list.filter((c) => c.seat).map((c) => c.seat.x + ',' + c.seat.y);
    const free = m.query('Building.Seats').filter((s) => taken.indexOf(s.x + ',' + s.y) < 0 && !(m.active('Cleaning') && m.query('Cleaning.IsDirty', [s.x, s.y])) && usable(m, s));
    if (!free.length) return;
    const defs = m.data('customers'), weights = {};
    Object.keys(defs).filter((id) => m.allowed(defs[id])).forEach((id) => { weights[id] = defs[id].weight; });
    const known = m.active('Regulars') ? m.call('Regulars.Visit').value : null;
    const type = known ? known.type : pick(m, weights), seat = free[Math.floor(m.random() * free.length)], [x, y] = m.query('World.Entry');
    const id = m.call('Agents.Spawn', { look: type, x, y }).value;
    m.state.list.push({ id, type, status: 'arriving', seat, left: 0, total: 0, order: 0, recipe: '', price: 0, paid: 0, satisfaction: 0, person: known ? known.id : 0 });
    if (!m.call('Agents.MoveTo', { id, goals: [[seat.x, seat.y]] }).ok) { remove(m, id); return; }
    m.emit('Arrived', { id, type });
  };
  const wait = (m, c, seconds) => { c.left = c.total = m.query('Clock.Ticks', seconds); };

  TF.module({
    id: 'Customers',
    requires: ['Clock', 'World', 'Building', 'Agents', 'Production', 'Orders', 'Economy'],
    optional: ['Menu', 'Cleaning', 'Trends', 'Weather', 'Expansion', 'Demand', 'Lighting', 'Regulars'],
    version: 4,
    migrations: { 4: (s) => { s.list.forEach((c) => { c.person = 0; }); return s; }, 3: (s) => { s.list.forEach((c) => { c.paid = 0; }); return s; }, 2: (s) => { s.list.forEach((c) => { c.price = 0; }); return s; } },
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
      'Orders.Served'({ client }, m) {
        const c = get(m, client);
        if (!c || c.status !== 'waiting') return;
        const ambience = Math.min(m.cfg.ambienceMax, m.query('Building.Sum', 'ambience') + m.bonus('ambience'));
        const light = m.active('Lighting') ? m.query('Lighting.Comfort', [c.seat.x, c.seat.y]) : 0;
        // 60 por rapidez, hasta 40 por precio (30 al recomendado), el ambiente y la luz.
        c.satisfaction = Math.max(0, Math.min(100, light + Math.round(60 * (c.left / c.total) + Math.min(40, 30 * valueOf(m, c.recipe)) + ambience)));
        c.order = 0;
        c.status = 'consuming';
        wait(m, c, m.data('customers')[c.type].consume);
      },
    },
    commands: {
      SetOpen({ open }, m) { m.state.open = !!open; m.state.spawnLeft = 1; return m.ok(); },
      AddReputation({ amount }, m) { m.state.reputation = Math.max(0, Math.min(100, m.state.reputation + amount)); return m.ok(); },
    },
    queries: {
      List: (a, m) => m.state.list,
      Seat: (id, m) => { const c = get(m, id); return (c && c.seat) || null; },
      Count: (a, m) => m.state.list.length,
      Reputation: (a, m) => Math.round(m.state.reputation),
    },
    tick(m) {
      if (m.state.open && --m.state.spawnLeft <= 0) {
        spawn(m);
        // Con reputación 0 llegan a la mitad de ritmo; con 100, a ritmo y medio.
        m.state.spawnLeft = m.query('Clock.Ticks', (m.cfg.spawnSeconds * (0.6 + 0.8 * m.random())) / ((0.5 + m.state.reputation / 100) * effect(m, 'customers.rate')));
      }
      m.state.list.slice().forEach((c) => {
        // Se mira cada tick en lugar de esperar un aviso: así nadie se queda a medio camino para siempre.
        if (c.status === 'arriving' || c.status === 'leaving') {
          if (m.query('Agents.Get', c.id).path.length) return;
          if (c.status === 'leaving') remove(m, c.id);
          else if (m.query('Agents.IsAt', { id: c.id, x: c.seat.x, y: c.seat.y })) { c.status = 'choosing'; wait(m, c, m.cfg.chooseSeconds); }
          else if (!m.call('Agents.MoveTo', { id: c.id, goals: [[c.seat.x, c.seat.y]] }).ok) leave(m, c, 'no_path');
          return;
        }
        if (--c.left > 0) return;
        const def = m.data('customers')[c.type];
        if (c.status === 'choosing') {
          const menu = menuOf(m);
          if (!menu.length) { leave(m, c, 'no_menu'); return; }
          const weights = {}, known = c.person ? m.query('Regulars.Get', c.person) : null;
          menu.forEach((id) => { weights[id] = (1 + ((def.likes || {})[id] || 0) + (((weather(m) || {}).likes || {})[id] || 0)) * trend(m, id) * (m.active('Demand') ? m.query('Demand.Appetite', id) : 1) * Math.pow(valueOf(m, id), 2) * (known && known.favourite === id ? 6 : 1); });
          c.recipe = pick(m, weights);
          // A partir de un 25 % más caro de lo que piensa gastar, algunos se van sin pedir.
          if (m.random() < 1 / (valueOf(m, c.recipe) * (def.budget || 1) * effect(m, 'customers.budget')) - 1.25) { leave(m, c, 'expensive'); return; }
          c.price = m.active('Menu') ? m.query('Menu.Price', c.recipe) : m.data('recipes')[c.recipe].price;
          c.order = m.call('Orders.Create', { client: c.id, recipe: c.recipe }).value;
          c.status = 'waiting';
          wait(m, c, def.patience * effect(m, 'customers.patience'));
        } else if (c.status === 'waiting') leave(m, c, 'impatient');
        else {
          const price = (c.price || m.data('recipes')[c.recipe].price) * effect(m, 'sales.price');
          c.paid = Math.round(price * (1 + ((def.tip + (c.person ? m.query('Regulars.Tip', c.person) : 0)) * c.satisfaction) / 100));
          m.call('Economy.Credit', { amount: c.paid, reason: 'sales' });
          leave(m, c, 'paid');
        }
      });
    },
  });
})();
