// Hiring: candidatos con nombre, rasgos y sueldo propios. Cada día se presentan otros; también se puede pagar por buscar más.
// Los rasgos ("traits") y lo que hacen están en employees.js. Sin este módulo se contrata directamente por puesto.
(function () {
  'use strict';
  const TF = gdjs.TF;
  const draw = (m, list) => list.splice(Math.floor(m.random() * list.length), 1)[0];
  const create = (m, types) => {
    const defs = m.data('employees'), traits = m.data('traits'), pool = Object.keys(traits).filter((id) => m.allowed(traits[id])), [a, b] = m.cfg.traits, own = [];
    for (let n = Math.round(a + m.random() * (b - a)); n > 0 && pool.length; n--) {
      const id = draw(m, pool);
      own.push(id);
      // Rasgos contrarios no van juntos.
      for (let i = pool.length - 1; i >= 0; i--) if ((traits[id].against || []).indexOf(pool[i]) >= 0 || (traits[pool[i]].against || []).indexOf(id) >= 0) pool.splice(i, 1);
    }
    const type = types[Math.floor(m.random() * types.length)], taken = m.state.list.map((c) => c.name).concat(m.query('Employees.List').map((e) => e.name));
    const names = m.cfg.names.filter((n) => taken.indexOf(n) < 0), ask = Math.max(0.5, (1 + own.reduce((n, id) => n + (traits[id].wage || 0), 0)) * (0.9 + m.random() * 0.2));
    return { id: m.newId(), type, name: names.length ? names[Math.floor(m.random() * names.length)] : '', traits: own, wage: Math.round(defs[type].wage * ask), hire: Math.round(defs[type].hire * ask) };
  };
  const refresh = (m) => {
    const defs = m.data('employees'), types = Object.keys(defs).filter((id) => !defs[id].owner && m.allowed(defs[id]));
    m.state.list = [];
    // Primero uno de cada puesto que sepa hacer cosas distintas; el resto, al azar.
    const order = types.slice();
    while (types.length && m.state.list.length < m.cfg.candidates) m.state.list.push(create(m, order.length ? [draw(m, order)] : types));
  };
  TF.module({
    id: 'Hiring',
    requires: ['Employees', 'Economy'],
    optional: ['Progression', 'Research'],
    defaults: { candidates: 4, traits: [1, 2], names: [], search: 15 }, // traits: cuántos rasgos, mínimo y máximo. search: precio de buscar otros
    state: () => ({ list: [] }), // { id, type, name, traits, wage, hire }
    start: refresh,
    restored(m) {
      m.state.list = m.state.list.filter((c) => m.data('employees')[c.type]);
      m.state.list.forEach((c) => { c.traits = c.traits.filter((id) => m.data('traits')[id]); });
      if (!m.state.list.length) refresh(m);
    },
    on: { 'Business.DayEnded': (d, m) => refresh(m) },
    commands: {
      Hire({ id }, m) {
        const c = m.state.list.find((o) => o.id === id);
        if (!c) return m.fail('ERR_UNKNOWN_ID');
        const r = m.call('Employees.Hire', c);
        if (r.ok) m.state.list = m.state.list.filter((o) => o !== c);
        return r;
      },
      Search(a, m) {
        const paid = m.call('Economy.Debit', { amount: m.cfg.search, reason: 'hiring' });
        if (paid.ok) refresh(m);
        return paid;
      },
    },
    queries: { List: (a, m) => m.state.list, SearchCost: (a, m) => m.cfg.search },
  });
})();
