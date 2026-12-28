// Owner: qué papel tiene el jugador. Un papel nuevo es una entrada en "roles".
//   owner: true -> hay un personaje dueño que camina y trabaja; las órdenes del jugador van a él. Mejora trabajando, como todo el personal.
//   owner: false -> el jugador solo dirige: sus órdenes van a quien sepa hacerlas.
//   cash: dinero extra al empezar. staff: quién trabaja ya al empezar.
// Si un juego no usa este módulo, las acciones del jugador son inmediatas.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('roles', { owner: 'boolean', cash: 'number?', staff: 'refs:employees?' }, 'none');
  TF.contentType('looks', {}, 'walk'); // aspectos para el dueño: cada uno es solo un id con su dibujo
  const begin = (m, role) => {
    const def = m.data('roles')[role];
    m.state.role = role;
    if (!def.owner) return def;
    const look = m.data('looks')[m.setup.look] ? m.setup.look : Object.keys(m.data('looks'))[0];
    m.state.id = m.call('Employees.Join', { type: m.cfg.type, name: m.setup.owner || '', look, at: m.cfg.at }).value;
    return def;
  };
  TF.module({
    id: 'Owner',
    requires: ['Employees', 'Economy'],
    defaults: { type: 'employee.owner', at: null }, // at: celda donde aparece; por defecto, la puerta
    state: () => ({ role: '', id: 0 }),
    start(m) {
      const roles = m.data('roles'), def = begin(m, roles[m.setup.role] ? m.setup.role : Object.keys(roles)[0]);
      if (def.cash) m.call('Economy.Credit', { amount: def.cash, reason: 'investment' });
      (def.staff || []).forEach((type) => m.call('Employees.Join', { type }));
    },
    // Partidas anteriores a este módulo: entra el primer papel de la lista.
    restored(m) { if (!m.data('roles')[m.state.role]) begin(m, Object.keys(m.data('roles'))[0]); },
    commands: {
      // Orden del jugador: la hace el dueño o, si no hay, quien sepa.
      Order({ task, ref }, m) { return m.call('Employees.Assign', { id: m.state.id, task, ref }); },
      Walk({ x, y }, m) { return m.state.id ? m.call('Employees.Walk', { id: m.state.id, x, y }) : m.fail('ERR_NOBODY'); },
    },
    queries: { Role: (a, m) => m.state.role, Id: (a, m) => m.state.id },
  });
})();
