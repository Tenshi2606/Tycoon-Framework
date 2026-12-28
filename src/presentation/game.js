// Pantalla de juego: une el local, la barra superior, los paneles y los diálogos.
// Lee con app.query y cambia con app.call: aquí no hay reglas del negocio.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  const ORDER = ['orders', 'build', 'stock', 'market', 'menu', 'staff', 'local', 'research', 'office', 'stats']; // los paneles nuevos van detrás
  const save = (ctx) => { const ok = TF.saveGame(ctx.rt); V.toast(ctx, t(ok ? 'ui.saved' : 'error.ERR_SAVE'), !ok); };
  const tabs = (app) => ORDER.concat(Object.keys(TF.panels).filter((id) => ORDER.indexOf(id) < 0)).filter((id) => TF.panels[id] && TF.panels[id].needs.every(app.isActive));

  const show = (s, tab) => Object.assign(s, { tab, open: true, page: 0, tool: null, selected: 0, recipe: '' });
  // Lo que se lee al pasar por encima de cada dato de arriba
  const tips = function (app, i) {
    if (!app.isActive('Statistics')) return '';
    const d = app.query('Statistics.Today'), income = V.sum(d.income), spent = V.sum(d.expenses), cfg = app.profile.modules.Business.config || {};
    return [t('ui.tip.cash', { income: Math.round(income), spent: Math.round(spent) }), t('ui.tip.hours', { open: V.clock(cfg.openMinute || 0), close: V.clock(cfg.closeMinute || 0) }), t('ui.tip.reputation'), t('ui.tip.people', { happy: d.happy, lost: d.lost })][i];
  };

  // Avisos de lo que necesita atención, arriba a la derecha del local. Pulsar uno lleva a su panel.
  const alerts = function (app, content) {
    const out = [];
    if (app.isActive('Suppliers')) {
      const boxes = app.query('Suppliers.Boxes').filter((b) => !b.left && !b.carried).length;
      if (boxes) out.push(['icon.box', t('ui.store_boxes', { n: boxes }), 'stock']);
      const need = new Set();
      app.query('Production.Menu').filter((id) => !app.isActive('Menu') || app.query('Menu.Enabled', id)).forEach((id) => Object.keys(content.recipes[id].ingredients).forEach((i) => need.add(i)));
      need.forEach((i) => { if (app.query('Inventory.Count', i) < 3 && !app.query('Suppliers.Incoming', i)) out.push([i, t('ui.alert.stock', { item: t(i) }), 'stock']); });
    }
    // Pedidos que nadie del equipo va a atender solo (nadie sabe, está en manual o su zona no llega)
    if (app.isActive('Employees') && app.query('Employees.Staff')) {
      const uncovered = {};
      app.query('Orders.List').forEach((o) => {
        if (o.status === 'pending' && !app.query('Building.Stations', content.recipes[o.recipe].station).some((b) => app.query('Employees.Covers', { task: 'prepare', at: [b.x, b.y] }))) uncovered.prepare = t('ui.alert.no_prepare');
        const seat = o.status === 'ready' && app.query('Customers.Seat', o.client);
        if (seat && !app.query('Employees.Covers', { task: 'serve', at: [seat.x, seat.y] })) uncovered.serve = t('ui.alert.no_serve');
      });
      Object.values(uncovered).forEach((text) => out.push(['icon.staff', text, 'staff']));
    }
    if (app.isActive('Employees')) app.query('Employees.List').filter((e) => e.energy < 25).forEach((e) => out.push(['icon.energy', t('ui.alert.tired', { name: e.name || t(e.type) }), 'staff']));
    if (app.isActive('Employees')) app.query('Employees.List').filter((e) => e.mood < 25 && !content.employees[e.type].owner).forEach((e) => out.push(['icon.mood', t('ui.alert.sad', { name: e.name || t(e.type) }), 'staff']));
    if (app.isActive('Finance') && app.query('Finance.Debt')) out.unshift(['icon.coin', t('ui.alert.debt', { n: Math.ceil(app.query('Finance.Debt')) }), 'market']);
    return out;
  };
  const drawAlerts = function (ctx) {
    const { ui, rt, s } = ctx, x = ui.width - V.SIDE - 220;
    alerts(rt.app, rt.content).slice(0, ui.compact ? 3 : 5).forEach(([icon, text, tab], i) => {
      if (ui.button('alert' + i, x, V.TOP + 8 + i * 38, 212, 34, text, { icon, size: 12, color: C.panelLight })) show(s, tab);
    });
  };

  // Objetivos: sobre el local, arriba a la izquierda; se pliegan al pulsarlos. Devuelve su alto.
  const drawObjectives = function ({ ui, rt, s }) {
    const app = rt.app, list = app.isActive('Objectives') ? app.query('Objectives.Active') : [];
    if (!list.length) return 0;
    const h = s.folded ? 28 : 28 + list.length * 32;
    if (ui.hit(8, V.TOP + 8, 250, h)) s.folded = !s.folded;
    ui.box(8, V.TOP + 8, 250, h, C.panel, 215);
    ui.text(t('ui.objectives'), 18, V.TOP + 14, { size: 13, color: C.accent });
    ui.text(s.folded ? '+' : '-', 18, V.TOP + 14, { size: 13, width: 230, align: 'right', color: C.accent });
    if (!s.folded) list.forEach((o, i) => {
      const y = V.TOP + 34 + i * 32;
      ui.text(t(o.id), 18, y, { size: 12, width: 175 });
      ui.text(Math.min(o.count, Math.floor(o.value)) + '/' + o.count, 150, y, { size: 12, width: 98, align: 'right' });
      ui.bar(18, y + 16, 230, 6, o.value / o.count, C.good);
    });
    return h + 8;
  };

  const drawBars = function (ctx) {
    const { ui, rt, s } = ctx, app = rt.app, W = ui.width, H = ui.height, phase = app.query('Business.Phase');
    const small = ui.compact, scale = small ? 1.5 : 2, gap = small ? 28 : 40, top = small ? 12 : 8;
    ui.panel(0, 0, W, V.TOP);
    const day = app.query('Clock.Day'), week = app.isActive('Demand') ? ' ' + t('ui.weekday.' + app.query('Demand.Weekday')) : '';
    const info = [['icon.coin', V.money(app.query('Economy.Cash')), 108, 150], ['icon.clock', (small ? day + week : t('ui.day', { day }) + week) + '  ' + (phase === 'closed' ? t('ui.closed') : V.clock(app.query('Clock.Minute'))), 176, 300],
      ['icon.star', app.query('Customers.Reputation') + '%', 78, 110], ['icon.people', app.query('Customers.Count'), 56, 80]];
    let x = small ? 6 : 12;
    info.forEach(([icon, text, narrow, wide], i) => {
      if (ui.inside(x, 0, small ? narrow : wide, V.TOP)) ui.tip(tips(app, i)); ui.sprite(icon, icon, x, top, { scale }); ui.text(text, x + gap, small ? 17 : 15, { size: small ? 14 : 18 }); x += small ? narrow : wide; });
    if (app.isActive('Progression')) {
      const [from, to] = app.query('Progression.Range'), w = small ? 34 : 90;
      ui.sprite('icon.level', 'icon.level', x, top, { scale });
      ui.text(small ? app.query('Progression.Level') : t('ui.level', { n: app.query('Progression.Level') }), x + gap, 8, { size: small ? 14 : 16 });
      ui.bar(x + gap, 30, w, 8, to === null ? 1 : (app.query('Progression.Xp') - from) / (to - from), C.good);
      x += gap + w + (small ? 8 : 12);
    }
    if (app.isActive('Weather')) {
      const now = app.query('Weather.Now');
      ui.sprite('weather', now, x, top, { scale });
      if (!small) ui.text(t(now) + '\n' + (app.query('Weather.Season') ? t(app.query('Weather.Season')) : ''), x + 38, 9, { size: 12 });
      if (ui.inside(x, 0, small ? 34 : 130, V.TOP)) ui.tip(t(now) + '\n' + V.effects(rt.content.weather[now].effects || {}) + (rt.content.weather[now].indoors ? '\n' + t('ui.indoors') : ''));
    }
    const pace = small ? 42 : 52, speeds = app.query('Clock.Speeds');
    speeds.forEach((v, i) => {
      const on = app.query('Clock.Speed') === v;
      if (ui.button('speed' + v, W - 56 - (speeds.length - i) * pace, 4, pace - 4, 40, v ? 'x' + v : '', { icon: v ? undefined : 'icon.pause', color: on ? C.accent : undefined }) || (ui.enabled && ui.key(48 + i))) app.call('Clock.SetSpeed', { speed: v });
    });
    if (ui.enabled && ui.key(32)) { // Espacio: pausa y vuelve a la velocidad que había
      const now = app.query('Clock.Speed');
      if (now) s.speed = now;
      app.call('Clock.SetSpeed', { speed: now ? 0 : s.speed || 1 });
    }
    if (ui.button('menu', W - 54, 4, 48, 40, '', { icon: 'icon.menu' })) s.dialog = 'pause';

    // Panel lateral: se cierra con su botón o volviendo a pulsar su pestaña.
    if (V.SIDE) {
      ui.panel(W - V.SIDE, V.TOP, V.SIDE, H - V.TOP);
      ui.text(t('ui.tab.' + s.tab), W - V.SIDE + 12, V.TOP + 12, { size: 18, color: C.accent });
      if (ui.button('shut', W - 46, V.TOP + 4, 40, 34, '', { icon: 'icon.close', sound: 'ui.back' })) { s.open = false; s.tool = null; }
      TF.panels[s.tab].draw(ctx, W - V.SIDE + 12, V.TOP + 44);
    }

    ui.panel(0, H - V.BOTTOM, W - V.SIDE, V.BOTTOM);
    const all = tabs(app), action = small ? 112 : 160, high = V.BOTTOM - 16, width = Math.min(106, Math.floor((W - V.SIDE - action - 28) / all.length)), named = width >= 72;
    all.forEach((id, i) => {
      const on = V.SIDE && s.tab === id;
      if (ui.button('tab' + id, 10 + i * width, H - V.BOTTOM + 8, width - 4, high, named && !small ? t('ui.tab.' + id) : '', { icon: TF.panels[id].icon, stacked: named && !small, size: width < 90 ? 11 : 12, color: on ? C.accent : undefined, tip: named && !small ? '' : t('ui.tab.' + id) })) { if (on) { s.open = false; s.tool = null; } else show(s, id); }
    });
    if (ui.enabled && (ui.key(69) || ui.key(81))) show(s, all[(all.indexOf(s.tab) + (ui.key(69) ? 1 : all.length - 1)) % all.length]); // Q y E
    const x0 = W - V.SIDE - action - 12, y0 = H - V.BOTTOM + 8, o = { size: small ? 15 : 18 };
    if (phase === 'closed') { if (ui.button('open', x0, y0, action, high, t('ui.open'), { color: C.good, ...o })) V.act(ctx, 'Business.Open'); }
    else if (ui.button('close', x0, y0, action, high, t(phase === 'open' ? 'ui.close' : 'ui.closing'), { color: C.bad, ...o, disabled: phase !== 'open' })) V.act(ctx, 'Business.Close');
  };

  // ---------- Diálogos: el juego espera debajo ----------
  const middle = (ui, h) => Math.max(4, Math.round((ui.height - h) / 2));
  const dialogs = {
    pause(ctx) {
      const { ui, s } = ctx, x = ui.width / 2 - 180, y = middle(ui, 400);
      ui.panel(x - 24, y, 408, 400);
      ui.text(t('ui.paused'), x, y + 20, { size: 24, width: 360, align: 'center', color: C.accent });
      [['resume', () => { s.dialog = ''; }], ['save', () => { save(ctx); s.dialog = ''; }], ['options', () => { s.dialog = 'options'; }], ['save_quit', () => { save(ctx); ctx.go('menu'); }]]
        .forEach(([id, fn], i) => { if (ui.button('d' + id, x, y + 66 + i * 64 + (i === 3 ? 64 : 0), 360, 54, t('ui.' + id), { size: 18 })) fn(); });
      ['help', 'log'].forEach((id, i) => { if (ui.button('d' + id, x + i * 184, y + 258, 176, 54, t('ui.' + id), { size: 18, disabled: id === 'help' && !(ctx.rt.profile.help || []).length })) { s.dialog = id; s.topic = 0; } });
    },
    // Ayuda: los temas de profile.help, uno por página
    help(ctx) {
      const { ui, s, rt } = ctx, list = rt.profile.help, h = Math.min(430, ui.height - 8), x = ui.width / 2 - 300, y = middle(ui, h), id = list[s.topic];
      ui.panel(x - 24, y, 648, h);
      ui.text(t('help.' + id), x, y + 18, { size: 22, width: 600, align: 'center', color: C.accent });
      ui.text(t('help.' + id + '.text'), x, y + 60, { size: 15, width: 600 });
      ui.text(s.topic + 1 + '/' + list.length, x, y + h - 46, { size: 14, width: 600, align: 'center', color: C.dim });
      if (ui.button('hback', x, y + h - 58, 140, 46, t('ui.back'), { sound: 'ui.back' })) s.dialog = 'pause';
      if (ui.button('hprev', x + 380, y + h - 58, 104, 46, '<', { disabled: !s.topic })) s.topic--;
      if (ui.button('hnext', x + 496, y + h - 58, 104, 46, '>', { disabled: s.topic >= list.length - 1 })) s.topic++;
    },
    // Los últimos avisos, del más nuevo al más antiguo
    log(ctx) {
      const { ui, s } = ctx, h = Math.min(520, ui.height - 8), x = ui.width / 2 - 260, y = middle(ui, h), rows = Math.floor((h - 130) / 26);
      ui.panel(x - 24, y, 568, h);
      ui.text(t('ui.log'), x, y + 18, { size: 22, width: 520, align: 'center', color: C.accent });
      if (!s.log.length) ui.text(t('ui.no_log'), x, y + 64, { width: 520, align: 'center', color: C.dim });
      s.log.slice(0, rows).forEach((o, i) => {
        ui.text(t('ui.day', { day: o.day }) + (o.minute < 0 ? '' : ' ' + V.clock(o.minute)), x, y + 58 + i * 26, { size: 11, color: C.dim });
        ui.text(o.text, x + 120, y + 56 + i * 26, { size: 13, width: 400, color: o.bad ? '224;130;120' : undefined });
      });
      if (ui.button('lback', x, y + h - 58, 520, 46, t('ui.back'), { sound: 'ui.back' })) s.dialog = 'pause';
    },
    incident(ctx) {
      const { ui, s, rt } = ctx, app = rt.app, id = app.query('Incidents.Pending'), x = ui.width / 2 - 230;
      if (!id) { s.dialog = ''; return; }
      const list = rt.content.incidents[id].options, top = middle(ui, 160 + list.length * 74);
      ui.panel(x - 24, top, 508, 160 + list.length * 74);
      ui.text(t(id), x, top + 20, { size: 22, width: 460, align: 'center', color: C.accent });
      ui.text(t(id + '.text'), x, top + 58, { size: 15, width: 460, align: 'center' });
      list.forEach((o, i) => {
        const y = top + 142 + i * 74;
        if (ui.button('o' + o.id, x, y, 460, 64, '', { disabled: o.cash < 0 && -o.cash > app.query('Economy.Cash') }) && V.act(ctx, 'Incidents.Choose', { option: o.id }).ok) s.dialog = '';
        ui.text(t(id + '.' + o.id), x, y + 10, { size: 16, width: 460, align: 'center' });
        ui.text(V.outcome(o), x, y + 36, { size: 12, width: 460, align: 'center', color: C.accent });
      });
    },
    options(ctx) { if (TF.drawOptions(ctx)) ctx.s.dialog = 'pause'; },
    day(ctx) {
      const { ui, s, rt } = ctx, x = ui.width / 2 - 180, d = rt.app.query('Statistics.History').slice(-1)[0], y = middle(ui, 400);
      ui.panel(x - 24, y, 408, 400);
      ui.text(t('ui.day_summary', { day: d.day }), x, y + 20, { size: 24, width: 360, align: 'center', color: C.accent });
      V.day(ctx, d, x, y + 76, 360);
      ui.text(t('ui.stat.result'), x, y + 270, { size: 18 });
      const net = V.sum(d.income) - V.sum(d.expenses);
      ui.text(V.money(net), x, y + 270, { size: 18, width: 360, align: 'right', color: net < 0 ? C.bad : C.good });
      if (ui.button('next_day', x, y + 324, 360, 54, t('ui.next_day'), { size: 18 })) s.dialog = '';
    },
  };

  TF.screen('game', {
    enter(ctx) {
      const { rt, s, scene } = ctx;
      if (!rt.app) TF.startGame(1, {}); // vista previa directa de la escena Game
      const app = rt.app;
      if (app.isActive('Company') && app.query('Company.Info').color) C.accent = app.query('Company.Info').color;
      Object.assign(s, { tab: tabs(app)[0], page: 0, choices: {}, tool: null, selected: 0, press: null, open: !ctx.ui.compact, folded: ctx.ui.compact, dialog: '', recipe: '', movie: null, topic: 0, toasts: [], log: [], cam: TF.camera.create(app.query('World.Rects')[0].reduce((r, v, i) => (i < 2 ? r.concat(v) : r.concat(r[i - 2] + v)), [])) });
      const sounds = rt.profile.eventSounds, toasts = rt.profile.eventToasts || [];
      app.listeners = [(ev) => {
        TF.vfx.event(ctx, ev);
        if (sounds[ev.type]) TF.audio.play(scene, sounds[ev.type]);
        if (toasts.indexOf(ev.type) >= 0) {
          // Los datos que son un id se muestran con su nombre; `name` ya es un nombre.
          const params = {};
          Object.keys(ev.data).forEach((k) => { params[k] = typeof ev.data[k] === 'string' && k !== 'name' ? t(ev.data[k]) : ev.data[k]; });
          V.toast(ctx, t('toast.' + ev.type, params));
        }
        if (ev.type === 'Customers.Finished' && ev.data.reason !== 'paid') V.toast(ctx, t('ui.lost.' + ev.data.reason), true);
        if (ev.type === 'Statistics.DayReady') { s.dialog = 'day'; s.dayEnded = true; }
      }];
    },
    draw(ctx) {
      const { ui, rt, s, dt, scene } = ctx, app = rt.app;
      TF.audio.music(scene, rt.profile.music.game);
      V.layout(ctx);
      if (!s.dialog && !s.movie && app.isActive('Cinematics')) {
        const q = app.query('Cinematics.Pending');
        if (q && !rt.settings.cinematics) app.call('Cinematics.Finish');
        else if (q) { s.tool = null; TF.movie.play(ctx, q.id, q.data, () => app.call('Cinematics.Finish')); V.layout(ctx); }
      }
      if (s.movie) {
        // El negocio espera mientras tanto.
        app.paused = true;
        app.update(dt);
        ui.enabled = false;
        TF.movie.update(ctx);
        TF.venue.draw(ctx);
        TF.movie.draw(ctx);
        return;
      }
      if (ui.key(27)) { // Esc: primero suelta lo que tengas en la mano; después abre o cierra la pausa
        if (!s.dialog && (s.tool || s.selected)) { s.tool = null; s.selected = 0; } else s.dialog = s.dialog ? '' : 'pause';
      }
      if (!s.dialog && app.isActive('Incidents') && app.query('Incidents.Pending')) s.dialog = 'incident';
      app.paused = !!s.dialog;
      app.update(dt);
      if (s.dayEnded) { s.dayEnded = false; save(ctx); }
      ui.enabled = !s.dialog;
      if (ui.enabled && ui.key(67)) { // C: centra el local
        const [rx, ry, rw, rh] = app.query('World.Rects')[0];
        s.cam.x = (rx + rw / 2) * 32; s.cam.y = (ry + rh / 2) * 32 - 16;
      }
      const v = TF.camera.view(ui), inView = ui.enabled && ui.inside(v.x, v.y, v.w, v.h) && !(s.objectives && ui.inside(8, V.TOP + 8, 250, s.objectives));
      TF.camera.update(ctx, inView && !s.overAlert, !!s.tool && !TF.venue.confirms(ctx), TF.venue.bounds(ctx));
      const [sx, sy] = TF.vfx.offset(ctx), { x: camX, y: camY } = s.cam;
      s.cam.x += sx; s.cam.y += sy;
      TF.venue.draw(ctx);
      s.cam.x = camX; s.cam.y = camY;
      TF.venue.input(ctx, inView && !s.overAlert);
      s.objectives = drawObjectives(ctx);
      ui.over = false;
      drawAlerts(ctx);
      TF.venue.toolbar(ctx);
      s.overAlert = ui.over;
      drawBars(ctx);
      s.toasts = s.toasts.filter((o) => (o.left -= dt) > 0);
      const tx = Math.round((ui.width - V.SIDE) / 2) - 212, ty = ui.height - V.BOTTOM - (s.tool ? 96 : 44);
      s.toasts.slice(ui.compact ? -2 : -4).forEach((o, i) => {
        ui.box(tx, ty - i * 40, 424, 34, o.bad ? C.bad : C.good, 235);
        ui.text(o.text, tx, ty + 8 - i * 40, { size: 15, width: 424, align: 'center' });
      });
      if (!s.dialog) return;
      ui.enabled = true;
      ui.box(0, 0, ui.width, ui.height, C.dark, 170);
      dialogs[s.dialog](ctx);
    },
  });
})();
