// Building: muebles y estaciones colocados en la cuadrícula. Un mueble nuevo es una entrada en "placeables".
//   seats: celdas (dentro del mueble) donde se sienta alguien. station: qué tipo de recetas prepara.
//   storage y ambience: números que suman todos los muebles colocados (Building.Sum).
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('placeables', {
    category: 'string', price: 'number', size: 'size', seats: 'cells?', station: 'string?', storage: 'number?', ambience: 'number?',
  });
  const footprint = (def, x, y) => {
    const list = [];
    for (let j = 0; j < def.size[1]; j++) for (let i = 0; i < def.size[0]; i++) list.push([x + i, y + j]);
    return list;
  };
  const seats = (m) => {
    const out = [];
    m.state.objects.forEach((o) => (m.data('placeables')[o.def].seats || []).forEach(([x, y]) => out.push({ object: o.id, x: o.x + x, y: o.y + y })));
    return out;
  };
  const put = (m, id, defId, x, y) => {
    const list = footprint(m.data('placeables')[defId], x, y), door = m.query('World.Door');
    if (list.some((c) => c[0] === door[0] && c[1] === door[1])) return m.fail('ERR_BLOCKS_PATH');
    const r = m.call('World.Occupy', { id, list });
    if (!r.ok) return r;
    m.state.objects.push({ id, def: defId, x, y });
    if (seats(m).every((s) => m.query('World.Path', { from: door, to: [s.x, s.y] }))) return m.ok(id);
    take(m, id);
    return m.fail('ERR_BLOCKS_PATH');
  };
  const take = (m, id) => {
    m.call('World.Release', { id });
    m.state.objects = m.state.objects.filter((o) => o.id !== id);
  };

  TF.module({
    id: 'Building',
    requires: ['World', 'Economy'],
    defaults: { refund: 0.5, start: [] }, // start: [{ def, x, y }]
    state: () => ({ objects: [], locked: false }),
    start(m) {
      m.cfg.start.forEach((o) => {
        const r = m.data('placeables')[o.def] ? put(m, m.newId(), o.def, o.x, o.y) : m.fail('ERR_UNKNOWN_DEF');
        if (!r.ok) TF.log.write('error', 'Building', 'Mueble inicial ' + JSON.stringify(o) + ': ' + r.code);
      });
    },
    restored(m) {
      m.state.objects = m.state.objects.filter((o) => {
        const def = m.data('placeables')[o.def];
        if (def && m.call('World.Occupy', { id: o.id, list: footprint(def, o.x, o.y) }).ok) return true;
        m.warn('Se quita ' + o.def + ' de la partida: ya no existe o no cabe');
        return false;
      });
    },
    commands: {
      Place({ def, x, y }, m) {
        const d = m.data('placeables')[def];
        if (!d) return m.fail('ERR_UNKNOWN_DEF');
        if (m.state.locked) return m.fail('ERR_LOCKED');
        if (d.price > m.query('Economy.Cash')) return m.fail('ERR_INSUFFICIENT_FUNDS');
        const r = put(m, m.newId(), def, x, y);
        if (!r.ok) return r;
        m.call('Economy.Debit', { amount: d.price, reason: 'building' });
        m.emit('Placed', { id: r.value, def });
        return r;
      },
      Remove({ id }, m) {
        const o = m.state.objects.find((q) => q.id === id);
        if (!o) return m.fail('ERR_UNKNOWN_ID');
        if (m.state.locked) return m.fail('ERR_LOCKED');
        take(m, id);
        m.call('Economy.Credit', { amount: Math.floor(m.data('placeables')[o.def].price * m.cfg.refund), reason: 'building' });
        m.emit('Removed', { id, def: o.def });
        return m.ok();
      },
      SetLocked({ locked }, m) { m.state.locked = !!locked; return m.ok(); },
    },
    queries: {
      Objects: (a, m) => m.state.objects,
      Seats: (a, m) => seats(m),
      Stations: (type, m) => m.state.objects.filter((o) => m.data('placeables')[o.def].station === type),
      Sum: (field, m) => m.state.objects.reduce((n, o) => n + (m.data('placeables')[o.def][field] || 0), 0),
      Refund: (defId, m) => Math.floor(m.data('placeables')[defId].price * m.cfg.refund),
      Locked: (a, m) => m.state.locked,
    },
  });
})();
