// Building: muebles y estaciones colocados en la cuadrícula. Un mueble nuevo es una entrada en "placeables".
//   gaps: celdas de su rectángulo que quedan libres (las esquinas de una mesa grande). opens: es una puerta; cerrada usa el dibujo "<id>.closed".
//   seats: celdas (dentro del mueble) donde se sienta alguien. Los que quedan sin paso (contra una pared, por ejemplo) no se usan, pero cada mueble necesita uno libre. station: qué tipo de recetas prepara.
//   storage y ambience: números que suman todos los muebles colocados (Building.Sum).
//   power: consumo eléctrico al día (lo cobra Finance). light: radio que alumbra, en celdas, y lightColor (lo usa Lighting).
//   rest: energía por segundo que recupera el personal ahí. walkable: se puede pasar (puertas, alfombras).
//   joins: se une a los de su clase (muros); con otro justo debajo usa el dibujo "<id>.top".
//   rotates: se puede girar 90 grados (rot 1); su dibujo girado es "<id>.side".
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('placeables', {
    category: 'string', price: 'number', size: 'size', rotates: 'boolean?', seats: 'cells?', gaps: 'cells?', station: 'string?', storage: 'number?', ambience: 'number?', power: 'number?', light: 'number?', lightColor: 'string?',
    rest: 'number?', walkable: 'boolean?', joins: 'boolean?', opens: 'boolean?',
  });
  const turn = ([x, y], rot) => (rot ? [y, x] : [x, y]);
  const footprint = (def, x, y, rot) => {
    const list = [], [w, h] = turn(def.size, rot), gaps = (def.gaps || []).map((c) => turn(c, rot).join());
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (gaps.indexOf(i + ',' + j) < 0) list.push([x + i, y + j]);
    return list;
  };
  const defOf = (m, o) => m.data('placeables')[o.def];
  const cellsOf = (m, o) => footprint(defOf(m, o), o.x, o.y, o.rot);
  const get = (m, id) => m.state.objects.find((o) => o.id === id);
  const seatsOf = (m, o) => (defOf(m, o).seats || []).map((s) => { const [x, y] = turn(s, o.rot); return { object: o.id, x: o.x + x, y: o.y + y }; });
  const seats = (m) => [].concat(...m.state.objects.map((o) => seatsOf(m, o))).filter((s) => m.query('World.Touchable', [s.x, s.y]));
  const useful = (d) => d.station || d.storage || d.rest;
  // Qué pasaría al poner o (id 0 si es nuevo): { code, seats: [{ x, y, ok }] }. ok: se llega a ese asiento.
  const check = (m, o) => {
    const list = cellsOf(m, o), door = m.query('World.Door');
    if (list.some((c) => c[0] === door[0] && c[1] === door[1])) return { code: 'ERR_BLOCKS_PATH', seats: [] };
    const plan = m.query('World.Plan', { id: o.id, list, walkable: defOf(m, o).walkable });
    if (plan.code !== 'OK') return { code: plan.code, seats: [] };
    const open = (q) => seatsOf(m, q).filter((s) => plan.touchable([s.x, s.y])).length;
    // Desde la puerta se llega a algún asiento de cada mesa y al lado de cada estación y almacén. Con el local abierto no se le quita el paso a ningún asiento.
    const fine = m.state.objects.filter((q) => q.id !== o.id).concat(o).every((q) => {
      const d = defOf(m, q);
      if (d.seats && !open(q)) return false;
      if (m.state.locked && d.seats && q !== o && open(q) < seatsOf(m, q).filter((s) => m.query('World.Touchable', [s.x, s.y])).length) return false;
      return !useful(d) || cellsOf(m, q).some(plan.touchable);
    });
    return { code: fine ? 'OK' : 'ERR_BLOCKS_PATH', seats: seatsOf(m, o).map((s) => ({ x: s.x, y: s.y, ok: plan.touchable([s.x, s.y]) })) };
  };
  const occupy = (m, o) => m.call('World.Occupy', { id: o.id, list: cellsOf(m, o), walkable: defOf(m, o).walkable });
  const put = (m, o) => {
    const { code } = check(m, o);
    if (code !== 'OK') return m.fail(code);
    occupy(m, o);
    m.state.objects.push(o);
    return m.ok(o.id);
  };
  const take = (m, id) => {
    m.call('World.Release', { id });
    m.state.objects = m.state.objects.filter((o) => o.id !== id);
  };
  // Lo colocado desde que se cerró se devuelve entero: equivocarse no cuesta dinero.
  const value = (m, o) => Math.floor(defOf(m, o).price * (o.fresh ? 1 : m.cfg.refund));
  const rotation = (def, rot) => (def.rotates && rot ? 1 : 0);

  TF.module({
    id: 'Building',
    requires: ['World', 'Economy'],
    defaults: { refund: 0.5, start: [], placeWhileLocked: true }, // start: [{ def, x, y, rot }]
    state: () => ({ objects: [], locked: false }), // { id, def, x, y, rot, fresh }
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
        const o = { id: m.newId(), def, x, y, rot: rotation(d, rot) };
        if (!m.state.locked) o.fresh = true;
        const r = put(m, o);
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
        const r = put(m, Object.assign({}, old, { x, y, rot: rotation(defOf(m, old), rot) }));
        if (r.ok) m.emit('Moved', { id, def: old.def }); else { occupy(m, old); m.state.objects.push(old); }
        return r;
      },
      Remove({ id }, m) {
        const o = get(m, id);
        if (!o) return m.fail('ERR_UNKNOWN_ID');
        if (m.state.locked) return m.fail('ERR_LOCKED');
        take(m, id);
        m.call('Economy.Credit', { amount: value(m, o), reason: 'building' });
        m.emit('Removed', { id, def: o.def });
        return m.ok();
      },
      // Quita lo último que se colocó desde que se cerró.
      Undo(a, m) { const o = m.state.objects.filter((q) => q.fresh).sort((p, q) => q.id - p.id)[0]; return o ? m.call('Building.Remove', { id: o.id }) : m.fail('ERR_NOTHING'); },
      SetLocked({ locked }, m) { m.state.locked = !!locked; if (locked) m.state.objects.forEach((o) => { delete o.fresh; }); return m.ok(); },
    },
    queries: {
      Objects: (a, m) => m.state.objects,
      Get: (id, m) => get(m, id) || null,
      Cells: (id, m) => { const o = get(m, id); return o ? cellsOf(m, o) : []; },
      // Celdas que ocuparía { def, x, y, rot }
      Footprint: ({ def, x, y, rot }, m) => footprint(m.data('placeables')[def], x, y, rotation(m.data('placeables')[def], rot)),
      // { def, x, y, rot, id }: ¿se puede poner ahí? { code, seats: [{ x, y, ok }] }. id: el mueble que se está moviendo.
      Check: ({ def, x, y, rot, id }, m) => check(m, { id: id || 0, def, x, y, rot: rotation(m.data('placeables')[def], rot) }),
      Seats: (a, m) => seats(m), // los que se pueden usar
      CanUndo: (a, m) => !m.state.locked && m.state.objects.some((o) => o.fresh),
      Stations: (type, m) => m.state.objects.filter((o) => defOf(m, o).station === type),
      Storages: (a, m) => m.state.objects.filter((o) => defOf(m, o).storage),
      // Muebles cuya definición tiene ese campo
      With: (field, m) => m.state.objects.filter((o) => defOf(m, o)[field]),
      Sum: (field, m) => m.state.objects.reduce((n, o) => n + (defOf(m, o)[field] || 0), 0),
      Value: (id, m) => { const o = get(m, id); return o ? value(m, o) : 0; }, // lo que dan por ese mueble
      Refund: (defId, m) => Math.floor(m.data('placeables')[defId].price * m.cfg.refund),
      Locked: (a, m) => m.state.locked,
    },
  });
})();
