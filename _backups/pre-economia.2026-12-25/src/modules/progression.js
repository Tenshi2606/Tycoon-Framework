// Progression: experiencia y nivel. El perfil dice qué eventos dan experiencia y cuánta hace falta.
// Cualquier definición con "level" queda bloqueada hasta ese nivel.
(function () {
  'use strict';
  const level = (m) => m.cfg.levels.filter((xp) => m.state.xp >= xp).length;
  const add = (m, amount) => {
    const before = level(m);
    m.state.xp += amount;
    if (level(m) > before) m.emit('LevelUp', { level: level(m) });
  };
  gdjs.TF.module({
    id: 'Progression',
    defaults: { levels: [0], xp: {} }, // levels: experiencia total para llegar a cada nivel; xp: { 'Modulo.Evento': cantidad }
    state: () => ({ xp: 0 }),
    start(m) { m.addGate((def) => (def.level > level(m) ? 'ERR_LEVEL' : '')); },
    on: { '*'(data, m, type) { if (m.cfg.xp[type]) add(m, m.cfg.xp[type]); } },
    commands: { AddXp({ amount }, m) { if (!(amount > 0)) return m.fail('ERR_INVALID_ARGUMENT'); add(m, amount); return m.ok(); } },
    queries: {
      Level: (a, m) => level(m),
      Xp: (a, m) => m.state.xp,
      // Experiencia total del nivel actual y del siguiente (null si es el último).
      Range: (a, m) => [m.cfg.levels[level(m) - 1], m.cfg.levels[level(m)] === undefined ? null : m.cfg.levels[level(m)]],
    },
  });
})();
