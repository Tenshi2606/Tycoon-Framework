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
  if (app.query('Inventory.Count', 'item.beer') < 5) app.call('Suppliers.Buy', { item: 'item.beer' });
};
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
    assert.strictEqual(app.query('Agents.List').length, 0);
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
    assert.strictEqual(app.query('Inventory.Count', 'item.beer'), 11);
    assert.strictEqual(code(app, 'Orders.Serve', { id }), 'ERR_WRONG_STATUS');
    const second = app.call('Orders.Create', { client: 0, recipe: 'recipe.beer' }).value;
    assert.strictEqual(code(app, 'Orders.Prepare', { id: second }), 'ERR_STATION_BUSY');
    app.call('Orders.Cancel', { id });
    app.call('Inventory.Remove', { items: { 'item.beer': 11 } });
    assert.strictEqual(code(app, 'Orders.Prepare', { id: second }), 'ERR_NO_STOCK');
  },
  'construir valida sitio, dinero, paso y horario'() {
    const app = newApp(), put = (def, x, y) => code(app, 'Building.Place', { def, x, y }), cash = app.query('Economy.Cash');
    assert.strictEqual(put('placeable.stool', 3, 3), 'ERR_CELL_OCCUPIED');
    assert.strictEqual(put('placeable.table_two', 14, 0), 'ERR_OUT_OF_BOUNDS');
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
  'el almacén tiene tope y la nevera lo amplía'() {
    const app = newApp(), buy = () => code(app, 'Suppliers.Buy', { item: 'item.beer' });
    assert.strictEqual(buy(), 'OK'); assert.strictEqual(buy(), 'OK');
    const cash = app.query('Economy.Cash');
    assert.strictEqual(buy(), 'ERR_NO_SPACE');
    assert.strictEqual(app.query('Economy.Cash'), cash);
    app.call('Building.Place', { def: 'placeable.fridge', x: 15, y: 0 });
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
  'quitar Statistics del perfil no rompe la jornada'() {
    const app = newApp(1, (p) => { p.modules.Statistics.enabled = false; });
    app.call('Business.Open');
    for (let i = 0; i < 3000; i++) { app.tick(); play(app, i); }
    assert.strictEqual(app.query('Business.Phase'), 'closed');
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
