// Pantalla de juego: une el local, la barra superior, los paneles y los diálogos.
// Lee con app.query y cambia con app.call: aquí no hay reglas del negocio.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  const ORDER = ['orders', 'build', 'stock', 'menu', 'staff', 'local', 'stats']; // los paneles nuevos van detrás
  const clock = (minute) => {
    const n = Math.floor(minute) % 1440;
    return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  };
  const save = (ctx) => { const ok = TF.storage.saveGame(ctx.rt.app); V.toast(ctx, t(ok ? 'ui.saved' : 'error.ERR_SAVE'), !ok); };
  const tabs = (app) => ORDER.concat(Object.keys(TF.panels).filter((id) => ORDER.indexOf(id) < 0)).filter((id) => TF.panels[id] && TF.panels[id].needs.every(app.isActive));

  // Objetivos: sobre el local, arriba a la izquierda; se pliegan al pulsarlos. Devuelve su alto.
  const drawObjectives = function ({ ui, rt, s }) {
    const app = rt.app, list = app.isActive('Objectives') ? app.query('Objectives.Active') : [];
    if (!list.length) return 0;
    const h = s.folded ? 28 : 28 + list.length * 32;
    if (ui.enabled && ui.clicked && ui.inside(8, V.TOP + 8, 250, h)) { ui.clicked = false; s.folded = !s.folded; }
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
    ui.panel(0, 0, W, V.TOP);
    const info = [['icon.coin', V.money(app.query('Economy.Cash')), 150], ['icon.clock', t('ui.day', { day: app.query('Clock.Day') }) + '  ' + (phase === 'closed' ? t('ui.closed') : clock(app.query('Clock.Minute'))), 270],
      ['icon.star', app.query('Customers.Reputation') + '%', 120], ['icon.people', app.query('Customers.Count'), 90]];
    let x = 12;
    info.forEach(([icon, text, w]) => { ui.sprite(icon, icon, x, 8, { scale: 2 }); ui.text(text, x + 40, 15, { size: 18 }); x += w; });
    if (app.isActive('Progression')) {
      const [from, to] = app.query('Progression.Range');
      ui.sprite('icon.level', 'icon.level', x, 8, { scale: 2 });
      ui.text(t('ui.level', { n: app.query('Progression.Level') }), x + 40, 8, { size: 16 });
      ui.bar(x + 40, 30, 110, 8, to === null ? 1 : (app.query('Progression.Xp') - from) / (to - from), C.good);
    }
    app.query('Clock.Speeds').forEach((v, i) => {
      const on = app.query('Clock.Speed') === v;
      if (ui.button('speed' + v, W - 300 + i * 52, 4, 48, 40, v ? 'x' + v : '', { icon: v ? undefined : 'icon.pause', color: on ? C.accent : undefined }) || (ui.enabled && ui.key(48 + i))) app.call('Clock.SetSpeed', { speed: v });
    });
    if (ui.button('menu', W - 60, 4, 52, 40, '', { icon: 'icon.menu' })) s.dialog = 'pause';

    ui.panel(W - V.SIDE, V.TOP, V.SIDE, H - V.TOP);
    ui.text(t('ui.tab.' + s.tab), W - V.SIDE + 12, V.TOP + 12, { size: 18, color: C.accent });
    TF.panels[s.tab].draw(ctx, W - V.SIDE + 12, V.TOP + 44);

    ui.panel(0, H - V.BOTTOM, W - V.SIDE, V.BOTTOM);
    tabs(app).forEach((id, i) => {
      if (ui.button('tab' + id, 10 + i * 106, H - V.BOTTOM + 8, 102, 64, t('ui.tab.' + id), { icon: TF.panels[id].icon, stacked: true, size: 13, color: s.tab === id ? C.accent : undefined })) { s.tab = id; s.page = 0; s.tool = null; s.selected = 0; }
    });
    const x0 = W - V.SIDE - 172, y0 = H - V.BOTTOM + 14;
    if (phase === 'closed') { if (ui.button('open', x0, y0, 160, 52, t('ui.open'), { color: C.good, size: 18 })) V.act(ctx, 'Business.Open'); }
    else if (ui.button('close', x0, y0, 160, 52, t(phase === 'open' ? 'ui.close' : 'ui.closing'), { color: C.bad, size: 18, disabled: phase !== 'open' })) V.act(ctx, 'Business.Close');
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
      V.day(ctx, d, x, 236, 360);
      ui.text(t('ui.stat.result'), x, 416, { size: 18 });
      const net = V.sum(d.income) - V.sum(d.expenses);
      ui.text(V.money(net), x, 416, { size: 18, width: 360, align: 'right', color: net < 0 ? C.bad : C.good });
      if (ui.button('next_day', x, 464, 360, 54, t('ui.next_day'), { size: 18 })) s.dialog = '';
    },
  };

  TF.screen('game', {
    enter(ctx) {
      const { rt, s, scene } = ctx;
      if (!rt.app) TF.startGame(false); // vista previa directa de la escena Game
      const app = rt.app;
      Object.assign(s, { tab: tabs(app)[0], page: 0, choices: {}, tool: null, selected: 0, press: null, dialog: '', toasts: [], cam: TF.camera.create(app.query('World.Rects')[0].reduce((r, v, i) => (i < 2 ? r.concat(v) : r.concat(r[i - 2] + v)), [])) });
      const sounds = rt.profile.eventSounds, toasts = rt.profile.eventToasts || [];
      app.listeners = [(ev) => {
        if (sounds[ev.type]) TF.audio.play(scene, sounds[ev.type]);
        if (toasts.indexOf(ev.type) >= 0) {
          // Los datos que son un id se muestran con su nombre.
          const params = {};
          Object.keys(ev.data).forEach((k) => { params[k] = typeof ev.data[k] === 'string' ? t(ev.data[k]) : ev.data[k]; });
          V.toast(ctx, t('toast.' + ev.type, params));
        }
        if (ev.type === 'Customers.Finished' && ev.data.reason !== 'paid') V.toast(ctx, t('ui.lost.' + ev.data.reason), true);
        if (ev.type === 'Statistics.DayReady') { s.dialog = 'day'; s.dayEnded = true; }
      }];
    },
    draw(ctx) {
      const { ui, rt, s, dt, scene } = ctx, app = rt.app;
      TF.audio.music(scene, rt.profile.music.game);
      if (ui.key(27)) { // Esc: primero suelta lo que tengas en la mano; después abre o cierra la pausa
        if (s.tool || s.selected) { s.tool = null; s.selected = 0; } else s.dialog = s.dialog ? '' : 'pause';
      }
      app.paused = !!s.dialog;
      app.update(dt);
      if (s.dayEnded) { s.dayEnded = false; save(ctx); }
      ui.enabled = !s.dialog;
      const v = TF.camera.view(ui), inView = ui.enabled && ui.inside(v.x, v.y, v.w, v.h) && !(s.objectives && ui.inside(8, V.TOP + 8, 250, s.objectives));
      TF.camera.update(ctx, inView, !!s.tool, TF.venue.bounds(ctx));
      TF.venue.draw(ctx);
      TF.venue.input(ctx, inView);
      s.objectives = drawObjectives(ctx);
      drawBars(ctx);
      s.toasts = s.toasts.filter((o) => (o.left -= dt) > 0);
      s.toasts.forEach((o, i) => {
        ui.box(300, ui.height - V.BOTTOM - 44 - i * 40, 424, 34, o.bad ? C.bad : C.good, 235);
        ui.text(o.text, 300, ui.height - V.BOTTOM - 36 - i * 40, { size: 15, width: 424, align: 'center' });
      });
      if (!s.dialog) return;
      ui.enabled = true;
      ui.box(0, 0, ui.width, ui.height, C.dark, 170);
      dialogs[s.dialog](ctx);
    },
  });
})();
