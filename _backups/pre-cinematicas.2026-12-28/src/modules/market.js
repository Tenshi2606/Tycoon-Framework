// Market: precio de los productos según oferta y demanda, noticias que cambian la oferta y ciclos de la economía.
//   items.supply: unidades que hay en el mercado en un día normal. Comprar las gasta y sube el precio; cada día se reponen.
//   shocks: { weight, days, supply: { item: factor }, seasons }   factor 0.4 = llega el 40 %; 2 = llega el doble. seasons: estaciones en las que puede pasar.
//   cycles: { weight, days: [min, max], effects }   auge, crisis... se elige otro al terminar.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('shocks', { weight: 'number', days: 'number', supply: 'amounts:items', seasons: 'refs:seasons?' }, 'none');
  TF.contentType('cycles', { weight: 'number', days: 'range', effects: 'effects?' }, 'none');
  TF.stat('market.prices', 'percent');
  const normal = (m, id) => m.data('items')[id].supply || m.cfg.supply;
  const season = (m) => (m.active('Weather') ? m.query('Weather.Season') : '');
  const factor = (m, id) => {
    const [low, high] = m.cfg.limits, stock = Math.max(1, m.state.stock[id] === undefined ? normal(m, id) : m.state.stock[id]);
    return Math.max(low, Math.min(high, Math.pow(normal(m, id) / stock, m.cfg.elasticity))) * Math.max(0.2, 1 + m.bonus('market.prices'));
  };
  const pick = (m, defs, ids) => {
    let n = m.random() * ids.reduce((s, id) => s + defs[id].weight, 0);
    return ids.find((id) => (n -= defs[id].weight) < 0) || ids[0] || '';
  };
  const cycle = (m) => {
    const defs = m.data('cycles'), ids = Object.keys(defs), id = pick(m, defs, ids.filter((c) => c !== m.state.cycle));
    if (!id) return;
    const [a, b] = defs[id].days;
    Object.assign(m.state, { cycle: id, cycleLeft: Math.round(a + m.random() * (b - a)) });
    m.setBonus(defs[id].effects || {});
  };
  // Cuánto llega hoy respecto a lo normal: estación y noticia.
  const arriving = (m, id) => {
    const s = m.data('seasons')[season(m)] || {}, k = m.data('shocks')[m.state.shock] || {};
    return ((s.supply || {})[id] || 1) * ((k.supply || {})[id] || 1);
  };
  const remember = (m) => Object.keys(m.data('items')).forEach((id) => {
    const list = m.state.history[id] || (m.state.history[id] = []);
    list.push(Math.round(factor(m, id) * 100) / 100);
    if (list.length > m.cfg.history) list.shift();
  });
  const nextDay = (m) => {
    const defs = m.data('shocks');
    if (m.state.shock && --m.state.shockLeft <= 0) m.state.shock = '';
    if (!m.state.shock && m.random() < m.cfg.shockChance) {
      const now = season(m), id = pick(m, defs, Object.keys(defs).filter((k) => m.allowed(defs[k]) && (!defs[k].seasons || !now || defs[k].seasons.indexOf(now) >= 0)));
      if (id) { Object.assign(m.state, { shock: id, shockLeft: defs[id].days }); m.emit('News', { id }); }
    }
    if (--m.state.cycleLeft <= 0) { cycle(m); if (m.state.cycle) m.emit('CycleChanged', { id: m.state.cycle }); }
    Object.keys(m.data('items')).forEach((id) => {
      const base = normal(m, id), goal = base * arriving(m, id), now = m.state.stock[id] === undefined ? base : m.state.stock[id];
      m.state.stock[id] = Math.max(1, (now + (goal - now) * m.cfg.recovery) * (1 + (m.random() - 0.5) * 2 * m.cfg.noise));
    });
    remember(m);
  };
  TF.module({
    id: 'Market',
    optional: ['Weather', 'Progression', 'Research'],
    // elasticity: cuánto se nota la escasez (0 = precio fijo). recovery: parte que se repone cada día. limits: precio mínimo y máximo respecto al normal.
    defaults: { supply: 80, elasticity: 0.6, recovery: 0.6, noise: 0.08, limits: [0.5, 3], shockChance: 0.3, history: 10 },
    state: () => ({ stock: {}, history: {}, shock: '', shockLeft: 0, cycle: '', cycleLeft: 0 }),
    start(m) { cycle(m); remember(m); },
    restored(m) {
      const items = m.data('items');
      [m.state.stock, m.state.history].forEach((map) => Object.keys(map).forEach((id) => { if (!items[id]) delete map[id]; }));
      if (!m.data('shocks')[m.state.shock]) m.state.shock = '';
      if (m.data('cycles')[m.state.cycle]) m.setBonus(m.data('cycles')[m.state.cycle].effects || {}); else cycle(m);
    },
    on: { 'Business.DayEnded': (d, m) => nextDay(m) },
    commands: {
      // Alguien compra: queda menos en el mercado.
      Take({ item, qty }, m) {
        if (!m.data('items')[item]) return m.fail('ERR_UNKNOWN_DEF');
        if (!(qty > 0)) return m.fail('ERR_INVALID_ARGUMENT');
        const now = m.state.stock[item] === undefined ? normal(m, item) : m.state.stock[item];
        m.state.stock[item] = Math.max(1, now - qty);
        return m.ok();
      },
    },
    queries: {
      Factor: (id, m) => factor(m, id), // 1 = precio normal
      History: (id, m) => m.state.history[id] || [],
      News: (a, m) => ({ id: m.state.shock, days: m.state.shockLeft }),
      Cycle: (a, m) => ({ id: m.state.cycle, days: m.state.cycleLeft }),
    },
  });
})();
