// Building: muebles y estaciones colocados en la cuadrícula. Un mueble nuevo es una entrada en "placeables".
//   seats: celdas (dentro del mueble) donde se sienta alguien. station: qué tipo de recetas prepara.
//   storage y ambience: números que suman todos los muebles colocados (Building.Sum).
//   power: consumo eléctrico al día (lo cobra Finance). light: radio que alumbra, en celdas, y lightColor (lo usa Lighting).
//   rest: energía por segundo que recupera el personal ahí. walkable: se puede pasar (puertas, alfombras).
//   joins: se une a los de su clase (muros); con otro justo debajo usa el dibujo "<id>.top".
//   rotates: se puede girar 90 grados (rot 1); su dibujo girado es "<id>.side".
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('placeables', {
    category: 'string', price: 'number', size: 'size', rotates: 'boolean?', seats: 'cells?', station: 'string?', storage: 'number?', ambience: 'number?', power: 'number?', light: 'number?', lightColor: 'string?',
    rest: 'number?', walkable: 'boolean?', joins: 'boolean?',
  });
  const turn = ([x, y], rot) => (rot ? [y, x] : [x, y]);
  const footprint = (def, x, y, rot) => {
    const list = [], [w, h] = turn(def.size, rot);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) list.push([x + i, y + j]);
    return list;
  };
  const defOf = (m, o) => m.data('placeables')[o.def];
  const cellsOf = (m, o) => footprint(defOf(m, o), o.x, o.y, o.rot);
  const get = (m, id) => m.state.objects.find((o) => o.id === id);
  const seats = (m) => {
    const out = [];
    m.state.objects.forEach((o) => (defOf(m, o).seats || []).forEach((s) => { const [x, y] = turn(s, o.rot); out.push({ object: o.id, x: o.x + x, y: o.y + y }); }));
    return out;
  };
  // Desde la puerta se llega a todos los asientos y al lado de todas las estaciones y almacenes.
  const useful = (d) => d.station || d.storage || d.rest;
  const reachable = (m) => seats(m).every((s) => m.query('World.Touchable', [s.x, s.y])) &&
    m.state.objects.every((o) => !useful(defOf(m, o)) || cellsOf(m, o).some((c) => m.query('World.Touchable', c)));
  const occupy = (m, o) => m.call('World.Occupy', { id: o.id, list: cellsOf(m, o), walkable: defOf(m, o).walkable });
  const put = (m, o) => {
    const list = cellsOf(m, o), door = m.query('World.Door');
    if (list.some((c) => c[0] === door[0] && c[1] === door[1])) return m.fail('ERR_BLOCKS_PATH');
    const r = occupy(m, o);
    if (!r.ok) return r;
    m.state.objects.push(o);
    if (reachable(m)) return m.ok(o.id);
    take(m, o.id);
    return m.fail('ERR_BLOCKS_PATH');
  };
  const take = (m, id) => {
    m.call('World.Release', { id });
    m.state.objects = m.state.objects.filter((o) => o.id !== id);
  };
  const rotation = (def, rot) => (def.rotates && rot ? 1 : 0);

  TF.module({
    id: 'Building',
    requires: ['World', 'Economy'],
    defaults: { refund: 0.5, start: [], placeWhileLocked: true }, // start: [{ def, x, y, rot }]
    state: () => ({ objects: [], locked: false }), // { id, def, x, y, rot }
    start(m) {
      m.cfg.start.forEach((o) => {
        const def = m.data('placeables')[o.def];
        const r = def ? put(m, { id: m.newId(), def: o.def, x: o.x, y: o.y, rot: rotation(def, o.rot) }) : m.fail('ERR_UNKNOWN_DEF');
        if (!r.ok) TF.log.write('error', 'Building', 'Mueble inicial ' + JSON.stringify(o) + ': ' + r.code);
      });
    },
    restored(m) {
      m.state.objects = m.state.objects.filter((o) => {
        if (defOf(m, o) && occupy(m, o).ok) return true;
        m.warn('Se quita ' + o.def + ' de la partida: ya no existe o no cabe');
        return false;
      });
    },
    commands: {
      Place({ def, x, y, rot }, m) {
        const d = m.data('placeables')[def];
        if (!d) return m.fail('ERR_UNKNOWN_DEF');
        if (m.state.locked && !m.cfg.placeWhileLocked) return m.fail('ERR_LOCKED');
        if (m.blocked(d)) return m.fail(m.blocked(d));
        if (d.price > m.query('Economy.Cash')) return m.fail('ERR_INSUFFICIENT_FUNDS');
        const r = put(m, { id: m.newId(), def, x, y, rot: rotation(d, rot) });
        if (!r.ok) return r;
        m.call('Economy.Debit', { amount: d.price, reason: 'building' });
        m.emit('Placed', { id: r.value, def, category: d.category });
        return r;
      },
      // Mover y girar es gratis. Si no cabe, se queda donde estaba.
      Move({ id, x, y, rot }, m) {
        const old = get(m, id);
        if (!old) return m.fail('ERR_UNKNOWN_ID');
        if (m.state.locked) return m.fail('ERR_LOCKED');
        take(m, id);
        const r = put(m, { id, def: old.def, x, y, rot: rotation(defOf(m, old), rot) });
        if (!r.ok) put(m, old); else m.emit('Moved', { id, def: old.def });
        return r;
      },
      Remove({ id }, m) {
        const o = get(m, id);
        if (!o) return m.fail('ERR_UNKNOWN_ID');
        if (m.state.locked) return m.fail('ERR_LOCKED');
        take(m, id);
        m.call('Economy.Credit', { amount: Math.floor(defOf(m, o).price * m.cfg.refund), reason: 'building' });
        m.emit('Removed', { id, def: o.def });
        return m.ok();
      },
      SetLocked({ locked }, m) { m.state.locked = !!locked; return m.ok(); },
    },
    queries: {
      Objects: (a, m) => m.state.objects,
      Get: (id, m) => get(m, id) || null,
      Cells: (id, m) => { const o = get(m, id); return o ? cellsOf(m, o) : []; },
      // Celdas que ocuparía { def, x, y, rot }
      Footprint: ({ def, x, y, rot }, m) => footprint(m.data('placeables')[def], x, y, rotation(m.data('placeables')[def], rot)),
      Seats: (a, m) => seats(m),
      Stations: (type, m) => m.state.objects.filter((o) => defOf(m, o).station === type),
      Storages: (a, m) => m.state.objects.filter((o) => defOf(m, o).storage),
      // Muebles cuya definición tiene ese campo
      With: (field, m) => m.state.objects.filter((o) => defOf(m, o)[field]),
      Sum: (field, m) => m.state.objects.reduce((n, o) => n + (defOf(m, o)[field] || 0), 0),
      Refund: (defId, m) => Math.floor(m.data('placeables')[defId].price * m.cfg.refund),
      Locked: (a, m) => m.state.locked,
    },
  });
})();
