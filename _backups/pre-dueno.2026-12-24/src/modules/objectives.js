// Objectives: metas con recompensa, en el orden del archivo. Una meta nueva es una entrada en "objectives".
//   Por evento:   { "event": "Orders.Served", "count": 10 }   match filtra por datos del evento; field suma ese dato en vez de contar 1.
//   Por consulta: { "query": "Economy.Cash", "count": 1000 }  arg es el argumento de la consulta.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('objectives', { event: 'string?', match: 'object?', field: 'string?', query: 'string?', arg: 'string?', count: 'number', cash: 'number?', xp: 'number?', level: 'number?' });
  const active = (m) => {
    const defs = m.data('objectives');
    return Object.keys(defs).filter((id) => m.state.done.indexOf(id) < 0 && m.allowed(defs[id])).slice(0, m.cfg.show);
  };
  const check = (m, id) => {
    const def = m.data('objectives')[id];
    if ((m.state.progress[id] || 0) < def.count) return;
    delete m.state.progress[id];
    m.state.done.push(id);
    if (def.cash) m.call('Economy.Credit', { amount: def.cash, reason: 'reward' });
    if (def.xp && m.active('Progression')) m.call('Progression.AddXp', { amount: def.xp });
    m.emit('Completed', { id });
  };
  TF.module({
    id: 'Objectives',
    requires: ['Economy'],
    optional: ['Progression'],
    defaults: { show: 3 },
    state: () => ({ done: [], progress: {} }),
    on: {
      '*'(data, m, type) {
        active(m).forEach((id) => {
          const def = m.data('objectives')[id], match = def.match || {};
          if (def.event !== type || Object.keys(match).some((k) => data[k] !== match[k])) return;
          m.state.progress[id] = (m.state.progress[id] || 0) + (def.field ? Math.max(0, data[def.field]) : 1);
          check(m, id);
        });
      },
    },
    queries: { Active: (a, m) => active(m).map((id) => ({ id, value: m.state.progress[id] || 0, count: m.data('objectives')[id].count })), Done: (a, m) => m.state.done },
    tick(m) {
      active(m).forEach((id) => {
        const def = m.data('objectives')[id];
        if (!def.query) return;
        // La consulta la eligen los datos: no se puede declarar en requires, así que va directa al kernel.
        const at = def.query.indexOf('.');
        if (!m.active(def.query.slice(0, at))) return;
        m.state.progress[id] = Number(m.app.query(def.query, def.arg)) || 0;
        check(m, id);
      });
    },
  });
})();
