// Pruebas automáticas de la simulación, sin motor ni dibujo. Uso: tools\run.cmd test
'use strict';
const assert = require('assert');
const { TF, loadProfile } = require('./lib');
const { profile, content } = loadProfile('content/bar/profile.json');
const copy = (v) => JSON.parse(JSON.stringify(v));
const newApp = (seed, change) => { const p = copy(profile); if (change) change(p); return TF.createApp(p, content, seed === undefined ? 1 : seed); };
const code = (app, name, args) => app.call(name, args).code;
const same = (a, b) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b));

// Un jugador que prepara y sirve cada segundo, y compra cerveza cuando queda poca.
const play = (app, tick) => {
  if (tick % 10) return;
  app.query('Orders.List').slice().forEach((o) => {
    if (o.status === 'pending') app.call('Orders.Prepare', { id: o.id });
    else if (o.status === 'ready') app.call('Orders.Serve', { id: o.id });
  });
  if (app.query('Inventory.Count', 'item.beer') + app.query('Suppliers.Incoming', 'item.beer') < 5) app.call('Suppliers.Buy', { item: 'item.beer' });
  store(app);
  app.query('Cleaning.Dirty').slice().forEach((d) => app.call('Cleaning.Clean', d));
};
const store = (app) => app.query('Suppliers.Boxes').filter((b) => !b.left && !b.carried).forEach((b) => app.call('Suppliers.Store', { id: b.id }));
const ticks = (app, n, each) => { for (let i = 0; i < n; i++) { app.tick(); if (each) each(app, i); } };
const rich = (seed, change) => newApp(seed, (p) => { p.modules.Economy.config.startingCash = 100000; if (change) change(p); });
const hire = (app, type) => { const r = app.call('Employees.Hire', { type }); assert.strictEqual(r.code, 'OK', type); return r.value; };
const day = (app, player) => {
  assert.strictEqual(code(app, 'Business.Open'), 'OK');
  for (let i = 0; i < 5000; i++) { app.tick(); if (player) player(app, i); if (app.query('Business.Phase') === 'closed') { app.flush(); app.flush(); return; } }
  assert.fail('La jornada no termina');
};

const tests = {
  'el arranque ordena las dependencias y no da errores'() {
    const app = newApp();
    assert.strictEqual(app.errors.length, 0);
    app.order.forEach((id, i) => TF.modules[id].requires.forEach((r) => assert(app.order.indexOf(r) < i, id + ' antes que ' + r)));
  },
  'un módulo sin su dependencia y un contenido incorrecto se rechazan con un mensaje'() {
    assert(newApp(1, (p) => { p.modules.Economy.enabled = false; }).errors.some((e) => /Building necesita Economy/.test(e)));
    assert(TF.validateContent({ items: {}, recipes: { 'recipe.x': { station: 'tap', seconds: 1, price: 1, ingredients: { 'item.nada': 1 } } } })[0].includes('item.nada'));
  },
  'una jornada atendida gana dinero y cuadra con las estadísticas'() {
    const app = newApp(), start = app.query('Economy.Cash');
    day(app, play);
    const d = app.query('Statistics.History')[0], total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    assert(d.happy > 5, 'clientes satisfechos: ' + d.happy);
    assert.strictEqual(app.query('Economy.Cash') - start, total(d.income) - total(d.expenses));
    assert(app.query('Economy.Cash') > start);
    assert.strictEqual(app.query('Clock.Day'), 2);
    assert.strictEqual(app.query('Agents.List').length, app.query('Employees.List').length);
    assert.strictEqual(app.query('Production.Jobs').length, 0);
  },
  'una jornada sin atender pierde clientes y reputación, y termina'() {
    const app = newApp();
    day(app);
    const d = app.query('Statistics.History')[0];
    assert.strictEqual(d.happy, 0);
    assert(d.lost > 0 && app.query('Customers.Reputation') < 50);
  },
  'cinco jornadas seguidas no dejan nada colgado'() {
    const app = newApp(7);
    for (let i = 0; i < 5; i++) day(app, play);
    assert.strictEqual(app.query('Statistics.History').length, 5);
    assert.strictEqual(app.query('Orders.List').length, 0);
  },
  'cada bebida consume sus ingredientes; sin ellos no se prepara'() {
    const app = newApp();
    const id = app.call('Orders.Create', { client: 0, recipe: 'recipe.beer' }).value;
    assert.strictEqual(code(app, 'Orders.Prepare', { id }), 'OK');
    assert.strictEqual(app.query('Inventory.Count', 'item.beer'), 14);
    assert.strictEqual(code(app, 'Orders.Serve', { id }), 'ERR_WRONG_STATUS');
    const second = app.call('Orders.Create', { client: 0, recipe: 'recipe.beer' }).value;
    assert.strictEqual(code(app, 'Orders.Prepare', { id: second }), 'ERR_STATION_BUSY');
    app.call('Orders.Cancel', { id });
    app.call('Inventory.Remove', { items: { 'item.beer': 14 } });
    assert.strictEqual(code(app, 'Orders.Prepare', { id: second }), 'ERR_NO_STOCK');
  },
  'construir valida sitio, dinero, paso y horario'() {
    const app = newApp(), put = (def, x, y) => code(app, 'Building.Place', { def, x, y }), cash = app.query('Economy.Cash');
    assert.strictEqual(put('placeable.stool', 3, 3), 'ERR_CELL_OCCUPIED');
    assert.strictEqual(put('placeable.table_two', 14, 7), 'ERR_OUT_OF_BOUNDS');
    assert.strictEqual(put('placeable.plant', 0, 5), 'ERR_BLOCKS_PATH');
    assert.strictEqual(put('placeable.plant', 0, 4), 'OK');
    assert.strictEqual(put('placeable.plant', 0, 6), 'OK');
    assert.strictEqual(put('placeable.plant', 1, 5), 'ERR_BLOCKS_PATH');
    assert.strictEqual(app.query('Economy.Cash'), cash - 50);
    app.call('Economy.Debit', { amount: app.query('Economy.Cash') });
    assert.strictEqual(put('placeable.stool', 10, 6), 'ERR_INSUFFICIENT_FUNDS');
    app.call('Business.Open');
    assert.strictEqual(put('placeable.stool', 10, 6), 'ERR_LOCKED');
  },
  'el almacén tiene tope y la estantería lo amplía'() {
    const app = newApp(), buy = () => code(app, 'Suppliers.Buy', { item: 'item.beer' });
    assert.strictEqual(buy(), 'OK'); assert.strictEqual(buy(), 'OK'); assert.strictEqual(buy(), 'OK'); // 15 + 30 de camino, de 50
    const cash = app.query('Economy.Cash');
    assert.strictEqual(buy(), 'ERR_NO_SPACE');
    assert.strictEqual(app.query('Economy.Cash'), cash);
    app.call('Building.Place', { def: 'placeable.shelf', x: 15, y: 0 });
    assert.strictEqual(buy(), 'OK');
  },
  'guardar en mitad de la jornada y cargar continúa exactamente igual'() {
    const a = newApp(3);
    a.call('Business.Open');
    for (let i = 0; i < 700; i++) { a.tick(); play(a, i); }
    const snap = copy(a.snapshot()), b = newApp(99);
    assert(snap.modules.Customers.state.list.length > 0, 'hay clientes dentro');
    assert.strictEqual(b.restore(snap).code, 'OK');
    for (let i = 700; i < 1200; i++) { a.tick(); play(a, i); b.tick(); play(b, i); }
    same(a.snapshot(), b.snapshot());
  },
  'una partida dañada o más nueva no cambia la actual'() {
    const app = newApp(), before = app.snapshot(), newer = copy(before);
    newer.modules.Economy.version = 99;
    assert.strictEqual(app.restore(null).code, 'ERR_BAD_SAVE');
    assert.strictEqual(app.restore(newer).code, 'ERR_NEWER_SAVE');
    same(app.snapshot(), before);
  },
  'cargar una partida con contenido que ya no existe quita solo eso'() {
    const app = newApp();
    app.call('Business.Open');
    for (let i = 0; i < 200; i++) app.tick();
    const snap = copy(app.snapshot());
    snap.modules.Building.state.objects.push({ id: 900, def: 'placeable.viejo', x: 12, y: 6 });
    snap.modules.Customers.state.list[0].type = 'customer.viejo';
    const n = snap.modules.Customers.state.list.length, b = newApp();
    assert.strictEqual(b.restore(snap).code, 'OK');
    assert.strictEqual(b.query('Customers.Count'), n - 1);
    assert.strictEqual(b.query('Building.Objects').length, 5);
  },
  'lo comprado tarda en llegar y hay que guardarlo; el mínimo repone solo'() {
    const app = newApp(), beer = () => app.query('Inventory.Count', 'item.beer');
    app.call('Suppliers.Buy', { item: 'item.beer' });
    const id = app.query('Suppliers.Boxes')[0].id;
    assert.strictEqual(code(app, 'Suppliers.Store', { id }), 'ERR_WRONG_STATUS');
    ticks(app, 50);
    assert.strictEqual(beer(), 15);
    assert.strictEqual(code(app, 'Suppliers.Store', { id }), 'OK');
    assert.strictEqual(beer(), 25);
    app.call('Suppliers.SetRule', { item: 'item.lemon', min: 5 });
    ticks(app, 60);
    store(app);
    ticks(app, 60);
    assert.strictEqual(app.query('Inventory.Count', 'item.lemon'), 10);
    assert.strictEqual(app.query('Suppliers.Boxes').length, 0);
  },
  'el personal lleva la jornada sin que nadie toque nada, y cobra'() {
    const app = rich(5);
    app.call('Building.Place', { def: 'placeable.shelf', x: 12, y: 0 });
    app.call('Suppliers.SetRule', { item: 'item.beer', min: 10 });
    ['employee.bartender', 'employee.waiter', 'employee.porter'].forEach((t) => hire(app, t));
    assert.strictEqual(code(app, 'Employees.Hire', { type: 'employee.waiter' }), 'ERR_NO_SLOTS');
    day(app);
    const d = app.query('Statistics.History')[0];
    assert(d.happy > 8 && d.happy > d.lost, 'satisfechos ' + d.happy + ', perdidos ' + d.lost);
    assert.strictEqual(d.expenses.wages, 65);
    assert(d.expenses.supplies > 0 && app.query('Inventory.Count', 'item.beer') > 0, 'repone cerveza');
    assert.strictEqual(app.query('Suppliers.Boxes').filter((b) => b.carried).length, 0);
  },
  'la zona de trabajo limita a quién atiende cada empleado'() {
    const app = rich(5), id = hire(app, 'employee.waiter');
    app.call('Employees.SetZone', { id, zone: [0, 0, 6, 8] }); // solo la mesa de la izquierda
    app.call('Business.Open');
    const sides = new Set();
    ticks(app, 1500, () => {
      app.query('Orders.List').forEach((o) => app.call('Orders.Prepare', { id: o.id }));
      const job = app.query('Employees.List')[0].job;
      if (job && job.task === 'serve') { const o = app.query('Orders.Get', job.ref), s = o && app.query('Customers.Seat', o.client); if (s) sides.add(s.x < 6); }
    });
    assert.deepStrictEqual([...sides], [true]);
  },
  'despedir a quien lleva algo no pierde ni el pedido ni la caja'() {
    const app = rich(5), id = hire(app, 'employee.porter');
    app.call('Building.Place', { def: 'placeable.shelf', x: 15, y: 0 });
    app.call('Suppliers.Buy', { item: 'item.beer' });
    for (let i = 0; i < 300 && !app.query('Suppliers.Boxes').some((b) => b.carried); i++) app.tick();
    assert(app.query('Suppliers.Boxes')[0].carried, 'lleva la caja');
    app.call('Employees.Fire', { id });
    assert.strictEqual(app.query('Inventory.Count', 'item.beer'), 25);
    assert.strictEqual(app.query('Agents.List').length, 0);
  },
  'guardar y cargar con personal trabajando continúa exactamente igual'() {
    const a = rich(11);
    ['employee.bartender', 'employee.waiter', 'employee.porter'].forEach((t) => hire(a, t));
    a.call('Upgrades.Buy', { id: 'upgrade.tools' });
    a.call('Suppliers.SetRule', { item: 'item.beer', min: 10 });
    a.call('Business.Open');
    ticks(a, 777);
    const b = newApp(99);
    assert.strictEqual(b.restore(copy(a.snapshot())).code, 'OK');
    ticks(a, 900); ticks(b, 900);
    same(a.snapshot(), b.snapshot());
  },
  'mover y girar un mueble es gratis y nunca lo pierde'() {
    const app = rich(1), cash = app.query('Economy.Cash'), table = app.query('Building.Objects').find((o) => o.def === 'placeable.table_two');
    const move = (x, y, rot) => code(app, 'Building.Move', { id: table.id, x, y, rot });
    assert.strictEqual(move(12, 2, 1), 'OK');
    assert.strictEqual(JSON.stringify(app.query('Building.Cells', table.id)), '[[12,2],[12,3],[12,4]]');
    same(app.query('Building.Seats').filter((s) => s.object === table.id).map((s) => [s.x, s.y].join()), ['12,2', '12,4']);
    assert.strictEqual(move(12, 7, 1), 'ERR_OUT_OF_BOUNDS');
    assert.strictEqual(move(8, 3, 0), 'ERR_CELL_OCCUPIED');
    const o = app.query('Building.Get', table.id);
    assert.deepStrictEqual([o.x, o.y, o.rot], [12, 2, 1]);
    assert.strictEqual(app.query('Economy.Cash'), cash);
  },
  'ampliar el local da terreno nuevo, respeta el orden y se guarda'() {
    const app = rich(), buy = (id) => code(app, 'Expansion.Buy', { id });
    const shelf = () => code(app, 'Building.Place', { def: 'placeable.shelf', x: 20, y: 2 });
    assert.strictEqual(shelf(), 'ERR_OUT_OF_BOUNDS');
    assert.strictEqual(buy('area.garden'), 'ERR_NEEDS_AREA');
    assert.strictEqual(buy('area.terrace'), 'OK');
    assert.strictEqual(buy('area.terrace'), 'ERR_WRONG_STATUS');
    assert.strictEqual(shelf(), 'OK');
    const b = newApp();
    b.restore(copy(app.snapshot()));
    assert.strictEqual(b.query('World.Inside', [20, 2]), true);
    assert(b.query('World.At', [20, 2]) > 0);
  },
  'el nivel bloquea contenido y las mejoras cambian los valores'() {
    const app = rich();
    assert.strictEqual(code(app, 'Building.Place', { def: 'placeable.fridge', x: 12, y: 0 }), 'ERR_LEVEL');
    app.call('Progression.AddXp', { amount: 60 });
    assert.strictEqual(code(app, 'Building.Place', { def: 'placeable.fridge', x: 12, y: 0 }), 'OK');
    const before = app.query('Inventory.Capacity');
    for (let i = 0; i < 5; i++) assert.strictEqual(code(app, 'Upgrades.Buy', { id: 'upgrade.storeroom' }), 'OK');
    assert.strictEqual(code(app, 'Upgrades.Buy', { id: 'upgrade.storeroom' }), 'ERR_MAX_LEVEL');
    assert.strictEqual(app.query('Inventory.Capacity'), before + 100);
    const b = newApp();
    b.restore(copy(app.snapshot()));
    assert.strictEqual(b.query('Inventory.Capacity'), before + 100);
  },
  'un objetivo se cumple una vez, paga y deja paso al siguiente'() {
    const app = newApp(), cash = app.query('Economy.Cash');
    assert.strictEqual(app.query('Objectives.Active')[0].id, 'objective.first_serves');
    for (let i = 0; i < 5; i++) app.emit('Orders.Served', { recipe: 'recipe.beer' });
    app.flush(); app.flush();
    assert.strictEqual(app.query('Economy.Cash'), cash + 50);
    assert(!app.query('Objectives.Active').some((o) => o.id === 'objective.first_serves'));
  },
  'subir los precios da más por venta, pero espanta clientes'() {
    const run = (price) => { const app = rich(3); app.call('Suppliers.Buy', { item: 'item.beer' }); app.call('Menu.SetPrice', { recipe: 'recipe.beer', price }); day(app, play); return app.query('Statistics.History')[0]; };
    const normal = run(8), dear = run(16);
    assert(dear.lost > normal.lost && dear.satisfaction < normal.satisfaction, JSON.stringify([normal, dear]));
    const app = newApp();
    app.call('Menu.SetEnabled', { recipe: 'recipe.beer', enabled: false });
    assert.strictEqual(code(app, 'Business.Open'), 'ERR_EMPTY_MENU');
  },
  'un asiento sucio no se usa hasta limpiarlo'() {
    const app = newApp(2, (p) => { p.modules.Cleaning.config.chance = 1; });
    app.call('Business.Open');
    ticks(app, 1200, (a) => a.query('Orders.List').slice().forEach((o) => a.call(o.status === 'pending' ? 'Orders.Prepare' : 'Orders.Serve', { id: o.id })));
    assert(app.query('Cleaning.Dirty').length > 0);
    app.query('Customers.List').filter((c) => c.seat).forEach((c) => assert(!app.query('Cleaning.IsDirty', [c.seat.x, c.seat.y])));
  },
  'una partida de la versión anterior se puede cargar'() {
    const app = newApp(), old = copy(app.snapshot());
    ['Expansion', 'Menu', 'Cleaning', 'Employees', 'Upgrades', 'Progression', 'Objectives'].forEach((id) => { delete old.modules[id]; });
    old.modules.World = { version: 1, state: {} };
    old.modules.Suppliers = { version: 1, state: {} };
    old.modules.Customers.version = 1;
    old.modules.Building.state.objects.forEach((o) => { delete o.rot; });
    assert.strictEqual(app.restore(old).code, 'OK');
    day(app, play);
  },
  'cada módulo opcional se puede quitar sin romper la jornada'() {
    ['Expansion', 'Menu', 'Cleaning', 'Employees', 'Upgrades', 'Progression', 'Objectives', 'Statistics'].forEach((id) => {
      const app = newApp(4, (p) => { p.modules[id].enabled = false; });
      assert.strictEqual(app.errors.length, 0, id);
      app.call('Business.Open');
      ticks(app, 3500, (a) => a.query('Orders.List').slice().forEach((o) => a.call(o.status === 'pending' ? 'Orders.Prepare' : 'Orders.Serve', { id: o.id })));
      assert.strictEqual(app.query('Business.Phase'), 'closed', id);
    });
  },
  'el reloj respeta pausa y velocidad'() {
    const app = newApp();
    app.call('Business.Open');
    const minutes = (speed) => { app.call('Clock.SetSpeed', { speed }); const m = app.query('Clock.Minute'); for (let i = 0; i < 60; i++) app.update(1 / 60); return app.query('Clock.Minute') - m; };
    assert.strictEqual(minutes(0), 0);
    assert(Math.abs(minutes(1) - 2.5) < 0.3 && Math.abs(minutes(4) - 10) < 0.3);
  },
  'los textos usan el idioma elegido y rellenan parámetros'() {
    TF.i18n.load('xx', { a: 'Hola {n}' }); TF.i18n.base = 'xx'; TF.i18n.load('yy', { b: 'B' }); TF.i18n.set('yy');
    assert.strictEqual(TF.t('a', { n: 3 }), 'Hola 3');
    assert.strictEqual(TF.t('nada'), 'nada');
  },
};

let failed = 0;
Object.keys(tests).forEach((name) => {
  const errorsBefore = TF.log.errors;
  try {
    tests[name]();
    const internal = TF.log.entries.slice(-(TF.log.errors - errorsBefore) || TF.log.entries.length).filter((e) => e.level === 'error' && /Fallo en|sin declarar|desconocid/.test(e.text));
    assert(!internal.length, internal.map((e) => e.source + ': ' + e.text).join('\n'));
    console.log('ok     ' + name);
  } catch (e) { failed++; console.log('FALLO  ' + name + '\n       ' + e.message); }
});
console.log(failed ? failed + ' pruebas fallidas' : Object.keys(tests).length + ' pruebas correctas');
process.exitCode = failed ? 1 : 0;
