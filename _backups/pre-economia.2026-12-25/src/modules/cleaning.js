// Cleaning: los asientos se ensucian al irse un cliente y no se pueden usar hasta limpiarlos. Al acabar el día queda todo limpio.
(function () {
  'use strict';
  const is = (m, x, y) => m.state.dirty.some((d) => d.x === x && d.y === y);
  // Si se mueve o vende el mueble, su suciedad desaparece con él.
  const prune = (d, m) => { const seats = m.query('Building.Seats'); m.state.dirty = m.state.dirty.filter((q) => seats.some((s) => s.x === q.x && s.y === q.y)); };
  gdjs.TF.stat('cleaning.dirt', 'percent');
  gdjs.TF.module({
    id: 'Cleaning',
    requires: ['Building'],
    defaults: { chance: 0.5 },
    state: () => ({ dirty: [] }), // { x, y }
    restored: (m) => prune(null, m),
    on: {
      'Customers.Finished'({ reason, seat }, m) {
        if (reason === 'paid' && !is(m, seat.x, seat.y) && m.random() < m.cfg.chance * (1 + m.bonus('cleaning.dirt'))) m.state.dirty.push({ x: seat.x, y: seat.y });
      },
      'Building.Moved': prune,
      'Building.Removed': prune,
      'Business.DayEnded'(d, m) { m.state.dirty = []; },
    },
    commands: {
      Clean({ x, y }, m) {
        if (!is(m, x, y)) return m.fail('ERR_UNKNOWN_ID');
        m.state.dirty = m.state.dirty.filter((d) => d.x !== x || d.y !== y);
        m.emit('Cleaned', { x, y });
        return m.ok();
      },
    },
    queries: { Dirty: (a, m) => m.state.dirty, IsDirty: ([x, y], m) => is(m, x, y) },
  });
})();
