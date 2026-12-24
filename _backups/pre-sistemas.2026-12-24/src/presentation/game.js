// Pantalla de juego: mundo, barra superior, panel lateral y diálogos.
// Lee con app.query y cambia con app.call: aquí no hay reglas del negocio.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme;
  const TOP = 48, SIDE = 256, BOTTOM = 80, ZOOM = 2, CELL = 32 * ZOOM, FLOOR_Y = TOP + 8 + CELL;
  const clock = (minute) => {
    const n = Math.floor(minute) % 1440;
    return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  };
  const money = (n) => t('ui.money', { n: Math.round(n) });
  const sum = (map) => Object.values(map).reduce((a, b) => a + b, 0);
  const toast = (ctx, text, bad) => { ctx.s.toasts.push({ text, bad, left: 3 }); if (ctx.s.toasts.length > 4) ctx.s.toasts.shift(); };
  // Ejecuta un command y avisa si no se pudo.
  const act = function (ctx, name, args) {
    const r = ctx.rt.app.call(name, args);
    if (!r.ok) { toast(ctx, t('error.' + r.code), true); TF.audio.play(ctx.scene, 'ui.denied'); }
    return r;
  };
  const nextStep = function (ctx, order) {
    if (order.status === 'pending') act(ctx, 'Orders.Prepare', { id: order.id });
    else if (order.status === 'ready') act(ctx, 'Orders.Serve', { id: order.id });
  };
  const save = (ctx) => { const ok = TF.storage.saveGame(ctx.rt.app); toast(ctx, t(ok ? 'ui.saved' : 'error.ERR_SAVE'), !ok); };

  // ---------- Mundo ----------
  const drawWorld = function (ctx) {
    const { ui, s, rt } = ctx, app = rt.app, [w, h] = app.query('World.Size'), door = app.query('World.Door');
    const px = (x) => s.originX + x * CELL, py = (y) => FLOOR_Y + y * CELL;
    for (let x = 0; x < w; x++) ui.sprite('wall' + x, 'tile.wall', px(x), py(-1), { scale: ZOOM });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ui.sprite('f' + x + ',' + y, (x + y) % 2 ? 'tile.floor_b' : 'tile.floor_a', px(x), py(y), { scale: ZOOM });
    ui.sprite('door', 'tile.door', px(door[0]), py(door[1]), { scale: ZOOM });

    const things = [], defs = rt.content.placeables;
    app.query('Building.Objects').forEach((o) => things.push({
      y: o.y + defs[o.def].size[1] - 0.1,
      draw: () => ui.sprite('o' + o.id, o.def, px(o.x), py(o.y), { scale: ZOOM, color: s.selected === o.id ? '255;210;120' : undefined }),
    }));
    app.query('Agents.List').forEach((a) => things.push({
      y: a.y + 1,
      draw: () => ui.sprite('a' + a.id, a.look + (a.path.length ? '.walk' : '.idle'), px(a.x), py(a.y) - CELL / 4, { scale: ZOOM, flip: a.flip }),
    }));
    things.sort((a, b) => a.y - b.y).forEach((o) => o.draw());

    app.query('Production.Jobs').forEach((j) => {
      const o = app.query('Building.Objects').find((q) => q.id === j.station);
      if (j.left > 0) ui.bar(px(o.x) + 4, py(o.y) - 12, CELL - 8, 10, 1 - j.left / j.total, C.accent);
      else ui.sprite('done' + j.ref, j.recipe, px(o.x) + 16, py(o.y) - 28, { scale: ZOOM });
    });
    app.query('Customers.List').forEach((c) => {
      if (c.status !== 'waiting' && c.status !== 'consuming') return;
      const a = app.query('Agents.Get', c.id), x = px(a.x) + CELL / 2 - 20, y = py(a.y) - 62;
      ui.box(x, y, 40, 46, C.text);
      ui.sprite('b' + c.id, c.recipe, x + 4, y + 2, { scale: ZOOM, opacity: c.status === 'consuming' ? 130 : 255 });
      if (c.status === 'waiting') ui.bar(x + 3, y + 36, 34, 8, c.left / c.total, c.left / c.total < 0.35 ? C.bad : C.good);
    });
  };

  const worldInput = function (ctx) {
    const { ui, s, rt } = ctx, app = rt.app, [w, h] = app.query('World.Size');
    if (ui.cancelled) { s.placing = ''; s.selected = 0; }
    const x = Math.floor((ui.mouseX - s.originX) / CELL), y = Math.floor((ui.mouseY - FLOOR_Y) / CELL);
    if (ui.over || !ui.enabled || x < 0 || y < 0 || x >= w || y >= h) return;
    if (s.placing) {
      const def = rt.content.placeables[s.placing];
      let free = true;
      for (let j = 0; j < def.size[1]; j++) for (let i = 0; i < def.size[0]; i++) {
        const ok = x + i < w && y + j < h && !app.query('World.At', [x + i, y + j]);
        free = free && ok;
        ui.box(s.originX + (x + i) * CELL, FLOOR_Y + (y + j) * CELL, CELL, CELL, ok ? C.good : C.bad, 120);
      }
      ui.sprite('ghost', s.placing, s.originX + x * CELL, FLOOR_Y + y * CELL, { scale: ZOOM, opacity: free ? 200 : 110 });
      if (ui.clicked) act(ctx, 'Building.Place', { def: s.placing, x, y });
      return;
    }
    if (!ui.clicked) return;
    if (s.tab === 'build') { s.selected = app.query('World.At', [x, y]); return; }
    // Pulsar a un cliente hace el siguiente paso de su pedido.
    const c = app.query('Customers.List').find((q) => q.order && q.seat && q.seat.x === x && q.seat.y === y);
    const order = c && app.query('Orders.Get', c.order);
    if (order) nextStep(ctx, order);
  };

  // ---------- Panel lateral ----------
  // Una pestaña nueva = una entrada aquí y su texto "ui.tab.<id>".
  const tabs = {
    orders(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, list = app.query('Orders.List');
      if (!list.length) ui.text(t('ui.no_orders'), x, y, { width: 232, color: C.dim });
      list.slice(0, 6).forEach((o, i) => {
        const c = app.query('Customers.List').find((q) => q.id === o.client), top = y + i * 86;
        ui.box(x, top, 232, 80, C.panelLight);
        ui.sprite('r' + o.id, o.recipe, x + 6, top + 4, { scale: ZOOM });
        ui.text(t(o.recipe), x + 46, top + 10, { width: 182 });
        if (c) ui.bar(x + 6, top + 36, 220, 6, c.left / c.total, c.left / c.total < 0.35 ? C.bad : C.good);
        const code = o.status === 'pending' ? app.query('Production.CanStart', o.recipe) : 'OK';
        const label = o.status === 'pending' ? (code === 'OK' ? 'ui.prepare' : 'status.' + code) : o.status === 'ready' ? 'ui.serve' : 'ui.preparing';
        if (ui.button('step' + o.id, x + 6, top + 46, 220, 30, t(label), { disabled: code !== 'OK' || o.status === 'preparing', color: o.status === 'ready' ? C.good : undefined })) nextStep(ctx, o);
      });
      if (list.length > 6) ui.text(t('ui.more_orders', { n: list.length - 6 }), x, y + 6 * 86, { color: C.dim });
    },
    build(ctx, x, y) {
      const { ui, rt, s } = ctx, app = rt.app, defs = rt.content.placeables, cash = app.query('Economy.Cash');
      if (app.query('Building.Locked')) { s.placing = ''; s.selected = 0; ui.text(t('ui.build_locked'), x, y, { width: 232, color: C.dim }); return; }
      const picked = app.query('Building.Objects').find((o) => o.id === s.selected);
      if (picked) {
        ui.text(t(picked.def), x, y, { width: 232, color: C.accent });
        if (ui.button('sell', x, y + 44, 232, 44, t('ui.sell', { n: app.query('Building.Refund', picked.def) }), { color: C.bad })) { act(ctx, 'Building.Remove', { id: picked.id }); s.selected = 0; }
        if (ui.button('unselect', x, y + 96, 232, 44, t('ui.back'), { sound: 'ui.back' })) s.selected = 0;
        return;
      }
      pages(ctx, x, y, Object.keys(defs), 7, 62, (id, top) => {
        if (ui.button('p' + id, x, top, 232, 56, t(id) + '\n' + money(defs[id].price), { size: 14, disabled: defs[id].price > cash, color: s.placing === id ? C.accent : undefined, icon: null })) s.placing = s.placing === id ? '' : id;
      });
    },
    stock(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, defs = rt.content.items, cash = app.query('Economy.Cash');
      ui.text(t('ui.capacity', { used: app.query('Inventory.Used'), max: app.query('Inventory.Capacity') }), x, y, { color: C.dim });
      pages(ctx, x, y + 28, Object.keys(defs), 6, 78, (id, top) => {
        const d = defs[id], cost = d.price * d.pack;
        ui.box(x, top, 232, 72, C.panelLight);
        ui.sprite('i' + id, id, x + 6, top + 4, { scale: ZOOM });
        ui.text(t(id), x + 44, top + 4, { size: 14, width: 130 });
        ui.text('x' + app.query('Inventory.Count', id), x + 176, top + 4, { width: 50, align: 'right', color: C.accent });
        if (ui.button('buy' + id, x + 44, top + 38, 182, 30, t('ui.buy', { qty: d.pack, n: cost }), { size: 14, disabled: cost > cash })) act(ctx, 'Suppliers.Buy', { item: id });
      });
    },
    stats(ctx, x, y) {
      const app = ctx.rt.app;
      if (!app.isActive('Statistics')) return;
      ctx.ui.text(t('ui.today'), x, y, { color: C.accent });
      drawDay(ctx, app.query('Statistics.Today'), x, y + 30, 232);
      const last = app.query('Statistics.History').slice(-5).reverse();
      ctx.ui.text(t('ui.last_days'), x, y + 220, { color: C.accent });
      last.forEach((d, i) => ctx.ui.text(t('ui.day_line', { day: d.day, n: Math.round(sum(d.income) - sum(d.expenses)) }), x, y + 250 + i * 26, { size: 14 }));
    },
  };
  const pages = function ({ ui, s }, x, y, ids, perPage, height, row) {
    const last = Math.ceil(ids.length / perPage) - 1, page = Math.min(s.page, last);
    ids.slice(page * perPage, (page + 1) * perPage).forEach((id, i) => row(id, y + i * height));
    if (last < 1) return;
    const bottom = y + perPage * height;
    if (ui.button('prev', x, bottom, 72, 36, '<', { disabled: page === 0 })) s.page = page - 1;
    ui.text(page + 1 + '/' + (last + 1), x + 76, bottom + 8, { width: 80, align: 'center' });
    if (ui.button('next', x + 160, bottom, 72, 36, '>', { disabled: page === last })) s.page = page + 1;
  };
  const drawDay = function ({ ui }, d, x, y, w) {
    const people = d.happy + d.lost, average = d.day ? d.satisfaction : people ? Math.round(d.satisfaction / people) : 0;
    [
      ['income', money(sum(d.income)), C.good], ['expenses', money(sum(d.expenses)), C.bad],
      ['served', sum(d.served)], ['happy', d.happy], ['lost', d.lost], ['satisfaction', average + '%'],
    ].forEach(([k, v, color], i) => {
      ui.text(t('ui.stat.' + k), x, y + i * 28, { size: 14 });
      ui.text(v, x, y + i * 28, { size: 14, width: w, align: 'right', color: color || C.text });
    });
  };

  // ---------- Barras ----------
  const drawBars = function (ctx) {
    const { ui, rt, s } = ctx, app = rt.app, W = ui.width, H = ui.height, phase = app.query('Business.Phase');
    ui.panel(0, 0, W, TOP);
    const info = [['icon.coin', money(app.query('Economy.Cash')), 190], ['icon.clock', t('ui.day', { day: app.query('Clock.Day') }) + '  ' + (phase === 'closed' ? t('ui.closed') : clock(app.query('Clock.Minute'))), 300],
      ['icon.star', app.query('Customers.Reputation') + '%', 120], ['icon.people', app.query('Customers.Count'), 90]];
    let x = 12;
    info.forEach(([icon, text, w]) => { ui.sprite(icon, icon, x, 8, { scale: ZOOM }); ui.text(text, x + 40, 15, { size: 18 }); x += w; });
    app.query('Clock.Speeds').forEach((v, i) => {
      const on = app.query('Clock.Speed') === v;
      if (ui.button('speed' + v, W - 300 + i * 52, 4, 48, 40, v ? 'x' + v : '', { icon: v ? undefined : 'icon.pause', color: on ? C.accent : undefined }) || (ui.enabled && ui.key(48 + i))) app.call('Clock.SetSpeed', { speed: v });
    });
    if (ui.button('menu', W - 60, 4, 52, 40, '', { icon: 'icon.menu' })) s.dialog = 'pause';

    ui.panel(W - SIDE, TOP, SIDE, H - TOP);
    ui.text(t('ui.tab.' + s.tab), W - SIDE + 12, TOP + 12, { size: 18, color: C.accent });
    tabs[s.tab](ctx, W - SIDE + 12, TOP + 44);

    ui.panel(0, H - BOTTOM, W - SIDE, BOTTOM);
    Object.keys(tabs).forEach((id, i) => {
      if (ui.button('tab' + id, 12 + i * 148, H - BOTTOM + 14, 140, 52, t('ui.tab.' + id), { icon: 'icon.' + id, size: 14, color: s.tab === id ? C.accent : undefined })) { s.tab = id; s.page = 0; s.placing = ''; s.selected = 0; }
    });
    ui.text(t('ui.tip.' + phase), 612, H - BOTTOM + 10, { size: 13, width: 220, color: C.dim });
    if (phase === 'closed') { if (ui.button('open', W - SIDE - 184, H - BOTTOM + 14, 172, 52, t('ui.open'), { color: C.good, size: 18 })) act(ctx, 'Business.Open'); }
    else if (ui.button('close', W - SIDE - 184, H - BOTTOM + 14, 172, 52, t(phase === 'open' ? 'ui.close' : 'ui.closing'), { color: C.bad, size: 18, disabled: phase !== 'open' })) act(ctx, 'Business.Close');
  };

  // ---------- Diálogos: el juego espera debajo ----------
  const dialogs = {
    pause(ctx) {
      const { ui, s } = ctx, x = ui.width / 2 - 180;
      ui.panel(x - 24, 180, 408, 350);
      ui.text(t('ui.paused'), x, 200, { size: 24, width: 360, align: 'center', color: C.accent });
      [['resume', () => { s.dialog = ''; }], ['save', () => { save(ctx); s.dialog = ''; }], ['options', () => { s.dialog = 'options'; }], ['save_quit', () => { save(ctx); ctx.go('menu'); }]]
        .forEach(([id, fn], i) => { if (ui.button('d' + id, x, 250 + i * 66, 360, 54, t('ui.' + id), { size: 18 })) fn(); });
    },
    options(ctx) { if (TF.drawOptions(ctx, ctx.ui.width / 2 - 240, 200)) ctx.s.dialog = 'pause'; },
    day(ctx) {
      const { ui, s, rt } = ctx, x = ui.width / 2 - 180, d = rt.app.query('Statistics.History').slice(-1)[0];
      ui.panel(x - 24, 160, 408, 380);
      ui.text(t('ui.day_summary', { day: d.day }), x, 180, { size: 24, width: 360, align: 'center', color: C.accent });
      drawDay(ctx, d, x, 236, 360);
      ui.text(t('ui.stat.result'), x, 416, { size: 18 });
      const net = sum(d.income) - sum(d.expenses);
      ui.text(money(net), x, 416, { size: 18, width: 360, align: 'right', color: net < 0 ? C.bad : C.good });
      if (ui.button('next_day', x, 464, 360, 54, t('ui.next_day'), { size: 18 })) s.dialog = '';
    },
  };

  TF.screen('game', {
    enter(ctx) {
      const { ui, rt, s, scene } = ctx;
      if (!rt.app) TF.startGame(false); // vista previa directa de la escena Game
      const app = rt.app;
      s.tab = 'orders'; s.page = 0; s.placing = ''; s.selected = 0; s.dialog = ''; s.toasts = [];
      s.originX = Math.max(0, (ui.width - SIDE - app.query('World.Size')[0] * CELL) / 2);
      const events = rt.profile.eventSounds;
      app.listeners = [(ev) => {
        if (events[ev.type]) TF.audio.play(scene, events[ev.type]);
        if (ev.type === 'Customers.Finished' && ev.data.reason !== 'paid') toast(ctx, t('ui.lost.' + ev.data.reason), true);
        if (ev.type === 'Statistics.DayReady') { s.dialog = 'day'; s.dayEnded = true; }
      }];
    },
    draw(ctx) {
      const { ui, rt, s, dt, scene } = ctx, app = rt.app;
      TF.audio.music(scene, rt.profile.music.game);
      if (ui.key(27)) { // Esc: primero suelta lo que tengas en la mano; después abre o cierra la pausa
        if (s.placing || s.selected) { s.placing = ''; s.selected = 0; } else s.dialog = s.dialog ? '' : 'pause';
      }
      app.paused = !!s.dialog;
      app.update(dt);
      if (s.dayEnded) { s.dayEnded = false; save(ctx); }
      ui.enabled = !s.dialog;
      drawWorld(ctx);
      drawBars(ctx);
      worldInput(ctx);
      s.toasts = s.toasts.filter((o) => (o.left -= dt) > 0);
      s.toasts.forEach((o, i) => {
        ui.box(300, ui.height - BOTTOM - 44 - i * 40, 424, 34, o.bad ? C.bad : C.good, 235);
        ui.text(o.text, 300, ui.height - BOTTOM - 37 - i * 40, { size: 15, width: 424, align: 'center' });
      });
      if (!s.dialog) return;
      ui.enabled = true;
      ui.box(0, 0, ui.width, ui.height, C.dark, 170);
      dialogs[s.dialog](ctx);
    },
  });
})();
