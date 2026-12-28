// Pruebas automáticas de la simulación, sin motor ni dibujo. Uso: tools\run.cmd test
'use strict';
const assert = require('assert');
const { TF, loadProfile } = require('./lib');
const { profile, content } = loadProfile('content/bar/profile.json');
const copy = (v) => JSON.parse(JSON.stringify(v));
// Partida sin lo que añade azar o hace el trabajo solo, para probar cada regla por separado. fullApp es el juego tal cual.
const QUIET = ['Owner', 'Weather', 'Incidents', 'Trends', 'Market', 'Demand', 'Rivals', 'Lighting'];
const newApp = (seed, change) => { const p = copy(profile); QUIET.forEach((id) => { p.modules[id].enabled = false; }); if (change) change(p); return TF.createApp(p, content, seed === undefined ? 1 : seed); };
const fullApp = (seed, setup, change) => { const p = copy(profile); if (change) change(p); return TF.createApp(p, content, seed === undefined ? 1 : seed, setup); };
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
    assert.strictEqual(code(app, 'Building.Remove', { id: app.query('Building.Objects')[0].id }), 'ERR_LOCKED');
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
    ['Expansion', 'Menu', 'Cleaning', 'Employees', 'Upgrades', 'Progression', 'Objectives', 'Company', 'Boosts', 'Campaigns', 'Research', 'Loans', 'Contracts'].forEach((id) => { delete old.modules[id]; });
    old.modules.World = { version: 1, state: {} };
    old.modules.Suppliers = { version: 1, state: {} };
    old.modules.Customers.version = 1;
    old.modules.Building.state.objects.forEach((o) => { delete o.rot; });
    assert.strictEqual(app.restore(old).code, 'OK');
    day(app, play);
  },
  'cada módulo opcional se puede quitar sin romper la jornada'() {
    Object.keys(profile.modules).filter((id) => !Object.keys(profile.modules).some((o) => TF.modules[o].requires.indexOf(id) >= 0) && id !== 'Business').concat(['Employees', 'Boosts']).forEach((id) => {
      const off = [id, ...{ Employees: ['Owner', 'Hiring'],Boosts: ['Campaigns'] }[id] || []];
      const app = fullApp(4, { role: 'role.director' }, (p) => { off.forEach((o) => { p.modules[o].enabled = false; }); });
      assert.strictEqual(app.errors.length, 0, id);
      app.call('Business.Open');
      ticks(app, 3500, (a) => a.query('Orders.List').slice().forEach((o) => a.call(o.status === 'pending' ? 'Orders.Prepare' : 'Orders.Serve', { id: o.id })));
      assert.strictEqual(app.query('Business.Phase'), 'closed', id);
    });
  },
  'el dueño lleva el negocio solo; en modo manual solo hace lo que se le manda'() {
    const app = fullApp(3, { role: 'role.owner', owner: 'Ana', look: 'look.two' }), id = app.query('Owner.Id'), me = () => app.query('Employees.List')[0];
    assert.strictEqual(me().name, 'Ana');
    assert.strictEqual(app.query('Agents.Get', id).look, 'look.two');
    assert.strictEqual(code(app, 'Employees.Fire', { id }), 'ERR_OWNER');
    assert.strictEqual(app.query('Employees.Wages') + app.query('Employees.Staff'), 0);
    day(app, (a) => { const p = a.query('Incidents.Pending'); if (p) a.call('Incidents.Choose', { option: content.incidents[p].options.find((o) => !(o.cash < 0)).id }); });
    assert(app.query('Statistics.History')[0].happy > 8, 'atiende solo: ' + app.query('Statistics.History')[0].happy);
    assert(me().xp > 10, 'aprende trabajando');
    app.call('Employees.SetAuto', { id, auto: false });
    app.call('Suppliers.Buy', { item: 'item.beer' });
    ticks(app, 200);
    app.query('Suppliers.Boxes').forEach((b) => app.call('Suppliers.Store', { id: b.id }));
    app.call('Business.Open');
    for (let i = 0; i < 600 && !app.query('Orders.List').length; i++) app.tick();
    ticks(app, 30);
    const order = app.query('Orders.List')[0], served = app.query('Statistics.Today').happy;
    assert.strictEqual(order.status, 'pending');
    assert.strictEqual(code(app, 'Owner.Order', { task: 'prepare', ref: order.id }), 'OK');
    ticks(app, 250);
    assert(!app.query('Orders.Get', order.id), 'un solo encargo prepara y sirve');
    assert(app.query('Statistics.Today').happy >= served);
  },
  'quien solo dirige empieza con equipo y sus órdenes van a quien sabe'() {
    const app = fullApp(3, { role: 'role.director' });
    assert.strictEqual(app.query('Owner.Id'), 0);
    assert.strictEqual(app.query('Employees.Staff'), 2);
    const who = app.call('Owner.Order', { task: 'clean', ref: '3,3' }).value;
    assert.strictEqual(app.query('Employees.List').find((e) => e.id === who).type, 'employee.waiter');
    assert.strictEqual(code(app, 'Owner.Order', { task: 'restock', ref: 1 }), 'ERR_NOBODY');
    assert.strictEqual(code(app, 'Owner.Walk', { x: 5, y: 5 }), 'ERR_NOBODY');
  },
  'un camarero sin barman también atiende las mesas'() {
    const app = fullApp(3, { role: 'role.director' });
    app.call('Employees.Fire', { id: app.query('Employees.List').find((e) => e.type === 'employee.bartender').id });
    day(app, (a) => { const p = a.query('Incidents.Pending'); if (p) a.call('Incidents.Choose', { option: content.incidents[p].options.find((o) => !(o.cash < 0)).id }); });
    assert(app.query('Statistics.History')[0].happy > 8, 'atendidos: ' + app.query('Statistics.History')[0].happy);
  },
  'el personal se cansa, descansa en el sofá y se forma pagando'() {
    const app = rich(2), id = hire(app, 'employee.waiter'), me = () => app.query('Employees.List')[0];
    assert.strictEqual(code(app, 'Building.Place', { def: 'placeable.staff_sofa', x: 12, y: 0 }), 'OK');
    me().energy = 5;
    ticks(app, 60);
    assert.strictEqual(me().job.task, 'rest');
    ticks(app, 150);
    assert(me().energy >= 90 && !me().job, 'recuperado: ' + me().energy);
    const cash = app.query('Economy.Cash');
    assert.strictEqual(code(app, 'Employees.Train', { id }), 'OK');
    assert.strictEqual(app.query('Employees.Skill', id), 2);
    assert.strictEqual(app.query('Economy.Cash'), cash - 60);
  },
  'los muros cortan el paso, las puertas no, y nunca aíslan un asiento'() {
    const app = rich(), wall = (x, y, def) => code(app, 'Building.Place', { def: def || 'placeable.wall', x, y });
    app.call('Building.Remove', { id: app.query('World.At', [8, 3]) });
    for (let y = 1; y < 7; y++) assert.strictEqual(wall(12, y), 'OK');
    assert.strictEqual(wall(12, 0), 'OK');
    const seat = app.call('Building.Place', { def: 'placeable.stool', x: 14, y: 3 });
    assert.strictEqual(seat.code, 'OK');
    assert.strictEqual(wall(12, 7), 'ERR_BLOCKS_PATH');
    assert.strictEqual(wall(12, 7, 'placeable.door'), 'OK');
    const path = app.query('World.Path', { from: [0, 5], goals: [[14, 3]] });
    assert(path.some(([x, y]) => x === 12 && y === 7), 'pasa por la puerta');
  },
  'nadie se queda atrapado al construir alrededor o encima'() {
    const app = rich(4), id = hire(app, 'employee.waiter'), a = () => app.query('Agents.Get', id), put = (x, y) => code(app, 'Building.Place', { def: 'placeable.wall', x, y });
    app.call('Employees.Walk', { id, x: 13, y: 6 });
    ticks(app, 120);
    assert.deepStrictEqual([a().x, a().y], [13, 6]);
    [[12, 6], [14, 6], [13, 5], [13, 7]].forEach(([x, y]) => assert.strictEqual(put(x, y), 'OK'));
    ticks(app, 3);
    assert(app.query('World.Reachable', [Math.round(a().x), Math.round(a().y)]), 'sale del encierro');
    app.call('Employees.Walk', { id, x: 11, y: 1 });
    ticks(app, 5);
    app.query('Agents.Get', id).path.slice(2, 3).forEach(([x, y]) => put(x, y)); // le cortan el camino
    ticks(app, 100);
    assert.deepStrictEqual([a().x, a().y], [11, 1]);
  },
  'construir al azar con clientes y personal dentro nunca deja a nadie colgado'() {
    [1, 2, 3].forEach((seed) => {
      const app = fullApp(seed, { role: 'role.owner' }, (p) => { p.modules.Economy.config.startingCash = 100000; p.modules.Incidents.enabled = false; });
      ['employee.waiter', 'employee.bartender', 'employee.porter'].forEach((t) => hire(app, t));
      let r = seed * 7919; const rnd = (n) => { r = (r * 48271) % 2147483647; return r % n; };
      const defs = ['placeable.wall', 'placeable.fence', 'placeable.table_two', 'placeable.plant', 'placeable.door', 'placeable.stool'];
      for (let d = 0; d < 2; d++) day(app, (g, i) => { if (i % 25 === 0 && i < 1200) g.call('Building.Place', { def: defs[rnd(defs.length)], x: rnd(16), y: rnd(8), rot: rnd(2) }); });
      ticks(app, 100);
      assert.strictEqual(app.query('Customers.Count'), 0);
      app.query('Agents.List').forEach((a) => assert(app.query('World.Touchable', [Math.round(a.x), Math.round(a.y)]), 'encerrado en ' + a.x + ',' + a.y));
    });
  },
  'el clima cambia con el calendario, afecta al negocio y nadie se sienta fuera si llueve'() {
    const app = rich(6, (p) => { p.modules.Weather.enabled = true; p.modules.Weather.config.hours = [1, 1]; }), seen = new Set();
    app.call('Expansion.Buy', { id: 'area.terrace' });
    app.query('Building.Objects').filter((o) => o.def === 'placeable.table_two').forEach((o) => app.call('Building.Remove', { id: o.id }));
    ['placeable.stool', 'placeable.stool'].forEach((def, i) => assert.strictEqual(code(app, 'Building.Place', { def, x: i ? 18 : 3, y: 3 }), 'OK'));
    let outside = 0;
    for (let d = 0; d < 8; d++) day(app, (g, i) => {
      seen.add(g.query('Weather.Now'));
      g.query('Customers.List').filter((c) => c.status === 'arriving' && c.seat.x === 18 && !c.seen).forEach((c) => { c.seen = 1; outside++; assert(!g.query('Weather.Def').indoors || g.query('Agents.Get', c.id).x > 0.5, 'llueve y se sienta fuera'); });
      play(g, i);
    });
    assert(seen.size >= 3 && outside > 0, [...seen].join());
    assert.strictEqual(app.query('Weather.Season'), 'season.summer');
  },
  'un suceso pide una decisión, la aplica y sus efectos caducan'() {
    const app = rich(1, (p) => { p.modules.Incidents.enabled = true; p.modules.Incidents.config = { chance: 1, firstDay: 1, seconds: [1, 1] }; });
    app.call('Business.Open');
    ticks(app, 30);
    const id = app.query('Incidents.Pending');
    assert(id);
    assert.strictEqual(code(app, 'Incidents.Choose', { option: 'nada' }), 'ERR_UNKNOWN_ID');
    assert.strictEqual(code(app, 'Incidents.Choose', { option: content.incidents[id].options[0].id }), 'OK');
    assert.strictEqual(app.query('Incidents.Pending'), '');
    app.call('Boosts.Add', { source: id, effects: { ambience: 5 }, days: 1 });
    assert.strictEqual(app.bonus('ambience') >= 5, true);
    app.emit('Business.DayEnded', { day: 1 }); app.flush();
    assert.strictEqual(app.query('Boosts.List').filter((b) => b.days < 1).length, 0);
  },
  'la investigación desbloquea recetas y productos'() {
    const app = rich();
    app.call('Building.Place', { def: 'placeable.coffee_machine', x: 12, y: 0 });
    assert(app.query('Production.Menu').indexOf('recipe.hot_chocolate') < 0);
    assert.strictEqual(code(app, 'Suppliers.Buy', { item: 'item.cocoa' }), 'ERR_RESEARCH');
    assert.strictEqual(code(app, 'Research.Unlock', { id: 'research.hot_drinks' }), 'ERR_NO_POINTS');
    app.call('Research.AddPoints', { amount: 100 });
    assert.strictEqual(code(app, 'Research.Unlock', { id: 'research.brand' }), 'ERR_RESEARCH');
    assert.strictEqual(code(app, 'Research.Unlock', { id: 'research.hot_drinks' }), 'OK');
    assert(app.query('Production.Menu').indexOf('recipe.hot_chocolate') >= 0);
    assert.strictEqual(app.query('Research.Points'), 80);
  },
  'un préstamo se devuelve por cuotas y retrasarse sale más caro'() {
    const app = newApp(), end = () => { app.emit('Business.DayEnding'); app.flush(); };
    assert.strictEqual(code(app, 'Loans.Take', { id: 'loan.small' }), 'OK');
    assert.strictEqual(app.query('Economy.Cash'), 700);
    assert.strictEqual(code(app, 'Loans.Take', { id: 'loan.small' }), 'ERR_RUNNING');
    end();
    assert.strictEqual(app.query('Loans.Current').left, 275);
    app.call('Economy.Debit', { amount: app.query('Economy.Cash'), reason: 'building' });
    end();
    assert(app.query('Loans.Current').left > 275 && app.query('Economy.Cash') === 0);
    app.call('Economy.Credit', { amount: 1000, reason: 'reward' });
    assert.strictEqual(code(app, 'Loans.Repay'), 'OK');
    assert.strictEqual(app.query('Loans.Current').id, '');
  },
  'un encargo cumplido paga; uno caducado quita reputación'() {
    const app = newApp(1), pick = () => { const id = app.query('Contracts.Offers').find((o) => o === 'contract.crowd' || o === 'contract.beers'); assert(id, app.query('Contracts.Offers').join()); assert.strictEqual(code(app, 'Contracts.Accept', { id }), 'OK'); return id; };
    const id = pick(), cash = app.query('Economy.Cash');
    for (let i = 0; i < content.contracts[id].count; i++) app.emit('Orders.Served', { recipe: 'recipe.beer' });
    app.flush();
    assert(app.query('Economy.Cash') >= cash + content.contracts[id].cash);
    pick();
    const rep = app.query('Customers.Reputation');
    for (let i = 0; i < 2; i++) { app.emit('Business.DayEnded', { day: i }); app.flush(); }
    assert.strictEqual(app.query('Contracts.Active').length, 0);
    assert(app.query('Customers.Reputation') < rep);
  },
  'campañas, modas, estilos e identidad funcionan y se guardan'() {
    const app = fullApp(1, { company: { name: 'La Luna', logo: 'logo.moon', difficulty: 'difficulty.easy' } }, (p) => { p.modules.Incidents.enabled = false; });
    assert.strictEqual(app.query('Company.Info').name, 'La Luna');
    assert.strictEqual(app.query('Economy.Cash'), 700);
    assert.strictEqual(code(app, 'Campaigns.Start', { id: 'campaign.flyers' }), 'OK');
    assert.strictEqual(code(app, 'Campaigns.Start', { id: 'campaign.flyers' }), 'ERR_RUNNING');
    assert.strictEqual(code(app, 'Company.SetStyle', { id: 'style.floor_dark' }), 'OK');
    const cash = app.query('Economy.Cash');
    app.call('Company.SetStyle', { id: 'style.floor_wood' }); app.call('Company.SetStyle', { id: 'style.floor_dark' });
    assert.strictEqual(app.query('Economy.Cash'), cash);
    day(app);
    assert.strictEqual(app.query('Trends.Recipe'), 'recipe.beer');
    const b = fullApp(9, null, (p) => { p.modules.Incidents.enabled = false; });
    assert.strictEqual(b.restore(copy(app.snapshot())).code, 'OK');
    same(b.snapshot(), app.snapshot());
    ['customers.rate', 'customers.patience', 'ambience'].forEach((s) => assert.strictEqual(b.bonus(s), app.bonus(s), s));
    ticks(app, 400); ticks(b, 400);
    same(b.snapshot(), app.snapshot());
  },
  'comprar mucho sube el precio y el mercado se recupera; una noticia cambia la oferta'() {
    const app = rich(5, (p) => { p.modules.Market.enabled = true; p.modules.Market.config.shockChance = 0; p.modules.Market.config.noise = 0; p.modules.Inventory.config.capacity = 1000; });
    const f = () => app.query('Market.Factor', 'item.beer'), start = f(), cost = app.query('Suppliers.Cost', 'item.beer');
    for (let i = 0; i < 8; i++) assert.strictEqual(code(app, 'Suppliers.Buy', { item: 'item.beer' }), 'OK');
    const high = f();
    assert(high > start * 1.3 && app.query('Suppliers.Cost', 'item.beer') > cost, start + ' -> ' + high);
    ticks(app, 100, store);
    day(app, play); day(app, play);
    assert(f() < high * 0.85, 'se recupera: ' + f());
    const snap = copy(app.snapshot());
    snap.modules.Market.state.shock = 'shock.beer_strike'; snap.modules.Market.state.shockLeft = 5;
    const calm = f();
    app.restore(snap);
    day(app, play); day(app, play);
    assert(f() > calm * 1.2, 'huelga: ' + calm + ' -> ' + f());
  },
  'la demanda cambia con la hora y la carta repetida cansa'() {
    const app = newApp(2, (p) => { p.modules.Demand.enabled = true; });
    assert(app.query('Demand.At', 1260) > app.query('Demand.At', 1085));
    const before = app.query('Demand.Appetite', 'recipe.beer');
    day(app, play);
    const after = app.query('Demand.Appetite', 'recipe.beer');
    assert(after < before && after >= 0.4);
    ticks(app, 5);
    assert.strictEqual(app.bonus('customers.rate'), app.query('Demand.Rate'));
  },
  'los rivales reaccionan, cierran sin dinero y se pueden comprar'() {
    const app = rich(6, (p) => { p.modules.Rivals.enabled = true; }), one = () => app.query('Rivals.List').find((r) => r.id === 'rival.tavern'), share = app.query('Rivals.Share');
    app.call('Menu.SetPrice', { recipe: 'recipe.beer', price: 16 });
    assert(app.query('Rivals.Share') < share, 'caro: menos parte');
    app.call('Menu.SetPrice', { recipe: 'recipe.beer', price: 4 });
    assert(app.query('Rivals.Share') > share, 'barato: más parte');
    const price = one().price;
    for (let i = 0; i < 6; i++) day(app, play);
    assert(one().price < price || one().wait || one().quality > 34, 'reacciona');
    const snap = copy(app.snapshot());
    Object.assign(snap.modules.Rivals.state.list[0], { cash: -500, wait: 0 });
    app.restore(snap);
    day(app, play);
    assert(one().wait > 0, 'cierra');
    const open = app.query('Rivals.List').find((r) => !r.wait);
    assert.strictEqual(code(app, 'Rivals.Buy', { id: open.id }), 'OK');
    assert.strictEqual(code(app, 'Rivals.Buy', { id: open.id }), 'ERR_WRONG_STATUS');
    day(app, play);
    assert(app.query('Statistics.History').slice(-1)[0].income.branches > 0);
  },
  'alquiler, luz e impuestos se pagan; lo que falta es deuda y nunca hay caja negativa'() {
    const app = newApp(3, (p) => { p.modules.Finance.config.taxDays = 1; });
    day(app, play);
    const spent = app.query('Statistics.History')[0].expenses;
    assert(spent.rent > 0 && spent.power === 3 && spent.taxes > 0, JSON.stringify(spent));
    app.call('Economy.Debit', { amount: app.query('Economy.Cash') });
    app.call('Business.Open'); app.call('Business.Close');
    ticks(app, 5);
    const debt = app.query('Finance.Debt');
    assert(debt > 0 && app.query('Economy.Cash') === 0);
    app.call('Economy.Credit', { amount: 5000, reason: 'loan' });
    app.call('Business.Open'); app.call('Business.Close');
    ticks(app, 5);
    assert.strictEqual(app.query('Finance.Debt'), 0);
  },
  'los candidatos traen rasgos que cambian a cada uno, y el ánimo decide si se queda'() {
    const app = rich(8), list = () => app.query('Hiring.List');
    assert.strictEqual(list().length, 4);
    for (let i = 0; i < 40; i++) {
      list().forEach((c) => c.traits.forEach((id) => assert(!c.traits.some((o) => (content.traits[id].against || []).indexOf(o) >= 0), c.traits.join())));
      assert.strictEqual(code(app, 'Hiring.Search'), 'OK');
    }
    const c = list()[0], wage = app.query('Employees.Wages');
    assert.strictEqual(code(app, 'Hiring.Hire', { id: c.id }), 'OK');
    assert.strictEqual(app.query('Employees.Wages') - wage, c.wage);
    assert.strictEqual(list().length, 3);
    const speed = (traits) => { const a = rich(9), id = a.call('Employees.Hire', { type: 'employee.waiter', traits }).value; a.call('Employees.Walk', { id, x: 10, y: 5 }); return a.query('Agents.Get', id).speed; };
    assert(speed(['trait.fast']) > speed([]) && speed([]) > speed(['trait.slow']));
    app.call('Employees.Hire', { type: 'employee.waiter', traits: ['trait.tidy'] });
    assert(app.bonus('cleaning.dirt') < 0);
    const e = app.query('Employees.List')[0], snap = copy(app.snapshot());
    snap.modules.Employees.state.list.forEach((o) => { o.mood = 0; o.traits = []; });
    app.restore(snap);
    assert.strictEqual(app.bonus('cleaning.dirt'), 0);
    assert.strictEqual(code(app, 'Employees.Raise', { id: e.id }), 'OK');
    assert(app.query('Employees.List')[0].mood === 25 && app.query('Employees.List')[0].wage > e.wage);
    for (let i = 0; i < 8; i++) { app.restore(Object.assign(copy(app.snapshot()), {})); const s = copy(app.snapshot()); s.modules.Employees.state.list.forEach((o) => { o.mood = 0; }); app.restore(s); day(app, play); }
    assert.strictEqual(app.query('Employees.Staff'), 0, 'sin ánimo se marchan');
  },
  'a quien mandas andar llega antes de volver a buscar trabajo'() {
    const app = fullApp(2, { role: 'role.owner' }), id = app.query('Owner.Id');
    app.call('Suppliers.Buy', { item: 'item.beer' });
    ticks(app, 52);
    app.call('Owner.Walk', { x: 14, y: 7 });
    ticks(app, 5);
    assert(!app.query('Employees.List')[0].job, 'sigue andando');
    ticks(app, 200);
    assert(app.query('Agents.Get', id) && !app.query('Suppliers.Boxes').length, 'después guarda la caja');
  },
  'de noche hay menos luz, una lámpara la mejora y un sitio iluminado gusta más'() {
    const app = rich(4, (p) => { p.modules.Lighting.enabled = true; p.modules.Clock.config.startMinute = 1400; }), at = [4, 2], dark = app.query('Lighting.At', at);
    assert.strictEqual(code(app, 'Building.Place', { def: 'placeable.candle', x: 4, y: 1 }), 'OK');
    assert(app.query('Lighting.At', at) > dark + 0.2);
    assert(app.query('Lighting.Comfort', at) > 0 && app.query('Lighting.Comfort', [15, 7]) <= 0);
    assert(rich(4, (p) => { p.modules.Lighting.enabled = true; }).query('Lighting.Sky').level > app.query('Lighting.Sky').level);
  },
  'lo que caduca se estropea al cerrar'() {
    const app = rich(1);
    app.call('Inventory.Add', { item: 'item.lemon', qty: 20 });
    day(app, play);
    assert.strictEqual(app.query('Inventory.Count', 'item.lemon'), 18);
  },
  'una partida de la 0.4 con personal se carga con ánimo, sueldo y rasgos'() {
    const old = copy(fullApp(5, { role: 'role.director' }).snapshot());
    ['Market', 'Demand', 'Rivals', 'Finance', 'Hiring', 'Lighting', 'Regulars', 'Cinematics', 'Achievements'].forEach((id) => { delete old.modules[id]; });
    old.modules.Customers.version = 3;
    old.modules.Employees.version = 2;
    old.modules.Employees.state.list.forEach((e) => { ['traits', 'wage', 'mood', 'walking'].forEach((k) => { delete e[k]; }); });
    const app = fullApp(6);
    assert.strictEqual(app.restore(old).code, 'OK');
    assert.strictEqual(app.query('Employees.Wages'), 50);
    assert(app.query('Hiring.List').length && app.query('Finance.Tax').days === 7);
    day(app, (a) => { const p = a.query('Incidents.Pending'); if (p) a.call('Incidents.Choose', { option: content.incidents[p].options.find((o) => !(o.cash < 0)).id }); });
    assert(app.query('Statistics.History')[0].happy > 5);
  },
  'pulsar de todo al azar durante varios días no rompe nada'() {
    for (let seed = 1; seed <= 4; seed++) {
      const errors = TF.log.errors, app = fullApp(seed, { role: seed % 2 ? 'role.owner' : 'role.director' }), q = app.query, r = (n) => Math.floor(Math.abs(Math.sin(++count * 12.9898 + seed) * 43758.5453) % 1 * n), any = (list) => list[r(list.length)];
      let count = 0;
      const keys = (type) => any(Object.keys(content[type])), who = () => (any(q('Employees.List')) || {}).id, cell = () => ({ x: r(24) - 4, y: r(16) - 4 });
      app.call('Economy.Credit', { amount: 3000, reason: 'loan' });
      const acts = [
        () => ['Business.Open'], () => (r(20) ? ['Business.Open'] : ['Business.Close']), () => ['Suppliers.Buy', { item: keys('items') }], () => ['Suppliers.SetRule', { item: keys('items'), min: r(20) }],
        () => ['Building.Place', { def: keys('placeables'), rot: r(2), ...cell() }], () => ['Building.Move', { id: (any(q('Building.Objects')) || {}).id, rot: r(2), ...cell() }], () => (r(6) ? ['Clock.SetSpeed', { speed: 1 }] : ['Building.Remove', { id: (any(q('Building.Objects')) || {}).id }]),
        () => ['Hiring.Hire', { id: (any(q('Hiring.List')) || {}).id }], () => (r(5) ? ['Employees.Raise', { id: who() }] : ['Employees.Fire', { id: who() }]), () => ['Employees.SetZone', { id: who(), zone: r(2) ? [r(10), r(5), 5, 4] : null }], () => ['Employees.SetAuto', { id: who(), auto: r(4) > 0 }],
        () => ['Employees.Train', { id: who() }], () => ['Building.Undo'], () => ['Cinematics.Finish'], () => ['Owner.Walk', cell()], () => ['Upgrades.Buy', { id: keys('upgrades') }], () => ['Expansion.Buy', { id: keys('areas') }], () => ['Menu.SetPrice', { recipe: keys('recipes'), price: 1 + r(25) }], () => ['Menu.SetEnabled', { recipe: keys('recipes'), enabled: r(4) > 0 }],
        () => ['Campaigns.Start', { id: keys('campaigns') }], () => ['Loans.Take', { id: keys('loans') }], () => ['Loans.Repay'], () => ['Contracts.Accept', { id: any(q('Contracts.Offers')) }], () => ['Research.Unlock', { id: keys('research') }], () => ['Company.SetStyle', { id: keys('styles') }], () => ['Rivals.Buy', { id: keys('rivals') }],
        () => { const o = any(q('Orders.List')); return ['Owner.Order', { task: r(2) ? 'prepare' : 'serve', ref: o && o.id }]; }, () => { const p = q('Incidents.Pending'); return ['Incidents.Choose', { option: p && any(content.incidents[p].options).id }]; },
      ];
      for (let i = 0; i < 9000; i++) {
        app.tick();
        if (i % 6 === 0) { const [name, args] = any(acts)(); app.call(name, args); }
        if (i % 500) continue;
        const text = JSON.stringify(app.snapshot());
        assert(q('Economy.Cash') >= 0 && !/:null|NaN/.test(text.replace(/"(seat|zone|job|at)":null/g, '')), 'semilla ' + seed + ', tick ' + i + ': ' + (text.match(/.{60}:null.{20}/) || [''])[0]);
        const again = fullApp(99);
        assert.strictEqual(again.restore(JSON.parse(text)).code, 'OK');
      }
      assert(q('Clock.Day') > 2, 'avanza: día ' + q('Clock.Day'));
      assert.strictEqual(TF.log.errors, errors, (TF.log.entries.filter((e) => e.level === 'error').pop() || {}).text);
    }
  },
  'los muebles caben en bordes y esquinas; un asiento sin paso no se usa'() {
    const app = rich(), put = (def, x, y, rot) => code(app, 'Building.Place', { def, x, y, rot });
    app.call('Progression.AddXp', { amount: 60 });
    app.query('Building.Objects').filter((o) => /table|plant/.test(o.def)).forEach((o) => app.call('Building.Remove', { id: o.id }));
    assert.strictEqual(put('placeable.table_four', 13, 5), 'OK', 'mesa grande en la esquina');
    assert.strictEqual(put('placeable.plant', 15, 7), 'OK', 'su esquina queda libre');
    [0, 1, 2].forEach((y) => assert.strictEqual(put('placeable.table_two', 0, y), 'OK', 'mesas seguidas junto a la pared'));
    const at = (x, y) => app.query('Building.Seats').some((s) => s.x === x && s.y === y);
    assert(!at(0, 1) && at(2, 1), 'el asiento encerrado no cuenta y el otro sí');
    const check = app.query('Building.Check', { def: 'placeable.table_two', x: 0, y: 3 }), rev = app.query('World.Rev');
    assert.strictEqual(check.code, 'OK');
    app.query('Building.Check', { def: 'placeable.stool', x: 99, y: 3 });
    assert.strictEqual(app.query('World.Rev'), rev, 'probar no cambia nada');
    for (let i = 0; i < 2; i++) day(app, (a, n) => { a.query('Customers.List').forEach((c) => assert(!c.seat || c.seat.x !== 0 || c.seat.y !== 1)); play(a, n); });
  },
  'con el local abierto no se le quita el paso a un asiento que se puede usar'() {
    const app = rich();
    app.call('Business.Open');
    assert.strictEqual(code(app, 'Building.Place', { def: 'placeable.wall', x: 2, y: 3 }), 'OK');
    assert.strictEqual(code(app, 'Building.Place', { def: 'placeable.wall', x: 3, y: 2 }), 'OK');
    assert.strictEqual(code(app, 'Building.Place', { def: 'placeable.wall', x: 3, y: 4 }), 'ERR_BLOCKS_PATH');
  },
  'deshacer devuelve todo lo pagado hasta que se abre'() {
    const app = rich(), cash = () => app.query('Economy.Cash'), start = cash();
    app.call('Building.Place', { def: 'placeable.stool', x: 12, y: 6 });
    const id = app.call('Building.Place', { def: 'placeable.shelf', x: 15, y: 0 }).value;
    app.call('Building.Move', { id: app.query('World.At', [12, 6]), x: 12, y: 5 });
    assert.strictEqual(code(app, 'Building.Undo'), 'OK');
    assert(!app.query('Building.Get', id), 'quita lo último colocado');
    app.call('Building.Undo');
    assert.strictEqual(cash(), start);
    assert.strictEqual(code(app, 'Building.Undo'), 'ERR_NOTHING');
    app.call('Building.Place', { def: 'placeable.shelf', x: 15, y: 0 });
    app.call('Business.Open'); app.call('Business.Close');
    ticks(app, 5);
    assert.strictEqual(app.query('Building.CanUndo'), false);
    assert.strictEqual(app.query('Building.Value', app.query('World.At', [15, 0])), 30);
  },
  'la gente entra y sale por la calle, y nadie construye ni se queda en ella'() {
    const app = rich(3), entry = app.query('World.Entry');
    assert.deepStrictEqual([...entry], [-2, 5]);
    assert.strictEqual(code(app, 'Building.Place', { def: 'placeable.plant', x: -1, y: 5 }), 'ERR_OUT_OF_BOUNDS');
    const id = hire(app, 'employee.porter'), a = app.query('Agents.Get', id);
    assert.strictEqual(a.x, -2);
    ticks(app, 60);
    assert(app.query('World.Inside', [Math.round(a.x), Math.round(a.y)]), 'entra');
    let first = null;
    day(app, (g, i) => { const c = g.query('Agents.List').find((o) => o.id !== id); if (!first && c) first = c.x; play(g, i); });
    assert(first !== null && first < 0);
    const flat = newApp(1, (p) => { p.modules.World.config.porch = 0; });
    assert.deepStrictEqual([...flat.query('World.Entry')], [0, 5]);
    day(flat, play);
  },
  'una cinemática sale una vez, en su momento, y se guarda que ya se vio'() {
    const app = newApp(1, (p) => { p.modules.Progression.config.xp = {}; }), now = () => (app.query('Cinematics.Pending') || {}).id;
    assert.strictEqual(now(), 'cinematic.welcome');
    assert.strictEqual(code(app, 'Cinematics.Finish'), 'OK');
    assert.strictEqual(now(), undefined);
    app.emit('Expansion.Bought', { id: 'area.terrace' }); app.flush();
    assert.strictEqual(app.query('Cinematics.Pending').data.id, 'area.terrace');
    app.call('Cinematics.Finish');
    app.emit('Expansion.Bought', { id: 'area.hall' }); app.flush();
    assert.strictEqual(now(), 'cinematic.expansion', 'repeat');
    app.call('Cinematics.Finish');
    app.emit('Incidents.Happened', { id: 'incident.band' }); app.flush();
    assert.strictEqual(now(), undefined, 'match');
    [1, 2].forEach(() => { app.emit('Rivals.Opened', { id: 'rival.tavern' }); app.flush(); });
    const b = newApp(5);
    b.restore(copy(app.snapshot()));
    assert.strictEqual(b.query('Cinematics.Pending').id, 'cinematic.rival');
    b.call('Cinematics.Finish');
    b.emit('Rivals.Opened', { id: 'rival.cafe' }); b.flush();
    assert.strictEqual(b.query('Cinematics.Pending'), null);
    assert(TF.validateContent({ cinematics: { 'cinematic.x': { steps: [{ texto: 'a' }] } } })[0].includes('texto'));
  },
  'los clientes contentos se hacen fieles, vuelven y dejan más propina'() {
    const app = rich(2, (p) => { p.modules.Regulars.config.chance = 1; p.modules.Regulars.config.happy = 60; p.modules.Regulars.config.visit = 1; }), back = new Set();
    app.call('Suppliers.SetRule', { item: 'item.beer', min: 20 });
    day(app, play);
    const list = () => app.query('Regulars.List');
    assert(list().length > 2, 'fieles: ' + list().length);
    assert.strictEqual(new Set(list().map((p) => p.name)).size, list().length, 'sin nombres repetidos');
    for (let i = 0; i < 2; i++) day(app, (a, n) => { a.query('Customers.List').forEach((c) => { if (c.person) back.add(c.person); }); play(a, n); });
    assert(back.size > 2 && list().some((p) => p.trust > 1), 'vuelven');
    const p = list().find((q) => q.trust === 1) || list()[0];
    for (let i = 0; i < 6; i++) { app.emit('Customers.Finished', { person: p.id, reason: 'impatient', satisfaction: 0 }); app.flush(); }
    assert(!app.query('Regulars.Get', p.id), 'maltratado, no vuelve');
  },
  'los logros se siguen todos a la vez y se consiguen una sola vez'() {
    const app = newApp();
    assert.strictEqual(app.query('Achievements.Active').length, Object.keys(content.achievements).length);
    for (let i = 0; i < 120; i++) app.emit('Orders.Served', { recipe: 'recipe.mojito' });
    app.flush();
    same(app.query('Achievements.Done'), ['achievement.served_100', 'achievement.mojitos']);
    assert.strictEqual(app.query('Achievements.Active').find((o) => o.id === 'achievement.served_500').value, 120);
  },
  'la ficha de una receta dice cuánto falta y cuántas salen'() {
    const app = rich();
    same(app.query('Production.Missing', 'recipe.lemonade'), { 'item.lemon': 2, 'item.sugar': 1 });
    app.call('Inventory.Add', { item: 'item.lemon', qty: 5 }); app.call('Inventory.Add', { item: 'item.sugar', qty: 9 });
    assert.strictEqual(app.query('Production.Servings', 'recipe.lemonade'), 2);
    same(app.query('Production.Missing', 'recipe.lemonade'), {});
  },
  'el clic derecho suelta la herramienta sin fallar'() {
    const app = newApp(), no = () => {}, ui = { rightReleased: true, mouseX: 0, mouseY: 0, enabled: true, down: false, clicked: false, key: () => false, held: () => false, tip: no };
    Object.assign(TF.camera, { cell: () => 32, toCell: () => [1, 1], view: () => ({ x: 0, y: 0, w: 1, h: 1 }) });
    const s = { cam: {}, tool: { kind: 'place', def: 'placeable.stool', rot: 0 }, press: { right: true, moved: false } };
    TF.venue.input({ ui, s, rt: { app, content } }, true);
    assert.strictEqual(s.tool, null);
  },
  'el barrio no invade el local, sus ampliaciones ni la acera'() {
    const rects = [[0, 0, 16, 8], [16, 0, 6, 11]], street = { dir: [-1, 0], entry: [-2, 5] }, seen = {};
    for (let x = -30; x < 45; x++) for (let y = -30; y < 40; y++) {
      const c = TF.scenery.at(profile.scenery, rects, street, x, y);
      if (x === -2 || x === -3) assert.strictEqual(c, null, 'acera');
      if (rects.some(([rx, ry, w, h]) => x >= rx - 1 && x <= rx + w && y >= ry - 2 && y <= ry + h)) assert.strictEqual(c, null, x + ',' + y);
      if (c && c.house) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert(rects.every(([rx, ry, w, h]) => x + i < rx - 1 || x + i > rx + w || y + j < ry - 2 || y + j > ry + h), 'casa en ' + x + ',' + y);
      if (c) seen[Object.keys(c)[0]] = true;
    }
    same(Object.keys(seen).sort(), ['house', 'pavement', 'plant', 'road']);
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
