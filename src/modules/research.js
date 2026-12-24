// Research: puntos de investigación que se ganan jugando y desbloquean contenido. Cualquier definición con "research" queda bloqueada hasta terminarla.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('research', { cost: 'number', needs: 'ref:research?' }, 'none');
  const can = (m, id) => {
    const def = m.data('research')[id];
    if (!def) return 'ERR_UNKNOWN_DEF';
    if (m.state.done.indexOf(id) >= 0) return 'ERR_MAX_LEVEL';
    if (def.needs && m.state.done.indexOf(def.needs) < 0) return 'ERR_RESEARCH';
    return m.blocked(def) || (def.cost > m.state.points ? 'ERR_NO_POINTS' : 'OK');
  };
  TF.module({
    id: 'Research',
    defaults: { points: {} }, // { 'Modulo.Evento': puntos }
    state: () => ({ points: 0, done: [] }),
    start(m) { m.addGate((def) => (def.research && m.state.done.indexOf(def.research) < 0 ? 'ERR_RESEARCH' : '')); },
    on: { '*'(data, m, type) { m.state.points += m.cfg.points[type] || 0; } },
    commands: {
      AddPoints({ amount }, m) { if (!(amount > 0)) return m.fail('ERR_INVALID_ARGUMENT'); m.state.points += amount; return m.ok(); },
      Unlock({ id }, m) {
        const code = can(m, id);
        if (code !== 'OK') return m.fail(code);
        m.state.points -= m.data('research')[id].cost;
        m.state.done.push(id);
        m.emit('Unlocked', { id });
        return m.ok();
      },
    },
    queries: { Points: (a, m) => m.state.points, Done: (id, m) => m.state.done.indexOf(id) >= 0, CanUnlock: (id, m) => can(m, id) },
  });
})();
