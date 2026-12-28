// Cinemáticas: dibuja los pasos de una entrada de "cinematics". La usan el juego (sobre el local) y el menú (la historia, sin local).
// Un paso puede llevar, todo opcional:
//   text: clave del diálogo. Con {company}, {owner} y los datos del evento. who: quién habla (clave de texto u "owner"). art: su retrato ("owner" = el dueño).
//   title: clave de un rótulo grande. picture: dibujo grande en el centro. dark: de 0 a 255, cuánto se tapa el fondo.
//   camera: "door", "entry", "owner", "center", "event" (donde pasó) o [x, y]. zoom: acercamiento.
//   actor: { id, look, from, to, near, remove }: un personaje que solo existe en la cinemática; from y to son sitios como los de camera.
//   vfx, sound: efecto y sonido al empezar. fade: [de, a] opacidad del negro mientras dura.
//   seconds: cuánto dura. Sin seconds, si hay texto o rótulo espera a que se pulse; si no, espera a que lleguen los actores.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, K = TF.camera, SPEED = 2.5, LETTERS = 45; // celdas y letras por segundo
  const appOf = (ctx) => (ctx.s.cam ? ctx.rt.app : null); // en el menú no hay local
  const owner = (app) => (app && app.isActive('Owner') && app.query('Owner.Id') ? app.query('Employees.List').find((e) => e.id === app.query('Owner.Id')) : null);

  // Un sitio con nombre -> [x, y] en celdas
  const place = function (ctx, at) {
    const app = appOf(ctx), M = ctx.s.movie;
    if (!app || Array.isArray(at)) return at;
    if (at === 'door') return app.query('World.Door');
    if (at === 'entry') return app.query('World.Entry');
    const me = owner(app), a = me && app.query('Agents.Get', me.id);
    if (at === 'owner' && a) return [a.x, a.y];
    const d = M.data, o = app.isActive('Building') && d.id && app.query('Building.Get', d.id), area = app.isActive('Expansion') && (ctx.rt.content.areas || {})[d.id];
    if (at === 'event' && typeof d.x === 'number') return [d.x, d.y];
    if (at === 'event' && o) return [o.x, o.y];
    const [x, y, w, h] = at === 'event' && area ? area.rect : app.query('World.Rects')[0];
    return [x + (w - 1) / 2, y + (h - 1) / 2];
  };
  const params = function (ctx) {
    const app = appOf(ctx), M = ctx.s.movie, me = owner(app), out = { company: app && app.isActive('Company') ? app.query('Company.Info').name : '', owner: (me && me.name) || t('ui.you') };
    Object.keys(M.data).forEach((k) => { out[k] = typeof M.data[k] === 'string' ? t(M.data[k]) : M.data[k]; });
    return out;
  };
  const enter = function (ctx) {
    const M = ctx.s.movie, step = M.steps[M.i], app = appOf(ctx);
    M.time = 0;
    if (step.dark !== undefined) M.dark = step.dark;
    if (step.camera && app) M.target = place(ctx, step.camera);
    if (step.zoom) M.zoom = step.zoom;
    if (step.sound) TF.audio.play(ctx.scene, step.sound);
    const d = step.actor;
    if (d && app) {
      const look = d.look === 'owner' ? (owner(app) ? app.query('Agents.Get', owner(app).id).look : 'employee.owner') : d.look;
      const a = M.actors[d.id] || (M.actors[d.id] = { key: 'mv' + d.id, look, path: [], x: 0, y: 0, flip: false });
      if (d.from) [a.x, a.y] = place(ctx, d.from);
      if (d.to) { const to = place(ctx, d.to).map(Math.round); a.path = app.query('World.Path', { from: [a.x, a.y], goals: [to], near: !!d.near }) || [to]; }
      a.remove = !!d.remove;
    }
    if (step.vfx && app) TF.vfx.play(ctx, step.vfx, (M.target || K.toCell(ctx.s.cam, ctx.ui, ctx.ui.width / 2, ctx.ui.height / 2)).map((n) => n + 0.5), params(ctx));
  };
  const finish = function (ctx) {
    const { s } = ctx, M = s.movie;
    s.movie = null;
    if (s.cam) { s.cam = M.cam; s.side = undefined; } // la cámara vuelve tal cual, sin compensar el panel lateral
    if (M.done) M.done();
  };

  TF.movie = {
    // data: datos del evento que la lanza. done: qué hacer al acabar o al saltarla.
    play(ctx, id, data, done) {
      const { s } = ctx;
      s.movie = { steps: ctx.rt.content.cinematics[id].steps, i: 0, time: 0, data: data || {}, done, actors: {}, dark: 0, target: null, zoom: 0, cam: s.cam && Object.assign({}, s.cam), bars: 0 };
      if (s.cam) s.cam = Object.assign({}, s.cam); // al acabar vuelve a donde estaba
      enter(ctx);
    },
    actors: (s) => (s.movie ? Object.values(s.movie.actors) : []),
    // Mueve la cámara y a los actores. Se llama antes de dibujar el local.
    update({ s, dt }) {
      const M = s.movie, soft = 1 - Math.exp(-3.5 * dt);
      M.time += dt;
      M.bars = Math.min(1, M.bars + dt * 3);
      if (s.cam) {
        if (M.target) { s.cam.x += ((M.target[0] + 0.5) * 32 - s.cam.x) * soft; s.cam.y += ((M.target[1] + 0.5) * 32 - s.cam.y) * soft; }
        if (M.zoom) s.cam.zoom += (M.zoom - s.cam.zoom) * soft;
      }
      Object.keys(M.actors).forEach((id) => {
        const a = M.actors[id];
        let left = SPEED * dt;
        while (a.path.length && left > 0) {
          const [x, y] = a.path[0], d = Math.hypot(x - a.x, y - a.y);
          if (x !== a.x) a.flip = x < a.x;
          if (d <= left) { a.x = x; a.y = y; a.path.shift(); } else { a.x += ((x - a.x) / d) * left; a.y += ((y - a.y) / d) * left; }
          left -= d;
        }
        if (a.remove && !a.path.length) delete M.actors[id];
      });
    },
    // Lo que va por encima: bandas, rótulos y diálogo. Devuelve true mientras siga.
    draw(ctx) {
      const { ui, s } = ctx, M = s.movie, step = M.steps[M.i], W = ui.width, H = ui.height, p = params(ctx), small = ui.compact;
      ui.enabled = true;
      if (M.dark) ui.box(-4, -4, W + 8, H + 8, C.dark, M.dark);
      const bar = Math.round((small ? 26 : 48) * M.bars);
      ui.box(-4, -4, W + 8, bar + 4, '8;6;12'); ui.box(-4, H - bar, W + 8, bar + 4, '8;6;12');
      const show = Math.min(255, Math.round(M.time * 600)), scale = small ? 4 : 6;
      if (step.picture) ui.sprite('mvpic' + M.i, step.picture, W / 2 - 16 * scale, H * (step.text ? 0.36 : 0.5) - 16 * scale, { scale, opacity: show });
      if (step.title) ui.box(-4, H * 0.3 - (small ? 14 : 22), W + 8, small ? 66 : 100, C.dark, Math.min(190, show));
      if (step.title) ui.text(t(step.title, p), 0, H * 0.3, { size: small ? 34 : 52, width: W, align: 'center', color: C.accent });
      let full = true;
      if (step.text) {
        const text = t(step.text, p), n = Math.floor(M.time * LETTERS), w = Math.min(W - 40, 760), h = small ? 104 : 128, x = (W - w) / 2, y = H - bar - h - (small ? 6 : 16);
        full = n >= text.length;
        const me = owner(appOf(ctx)), look = step.art === 'owner' ? (me ? ctx.rt.app.query('Agents.Get', me.id).look : 'employee.owner') + '.idle' : step.art, left = look ? 112 : 24;
        ui.box(x, y, w, h, C.panel, 245);
        if (look) { ui.box(x + 12, y + 14, 84, h - 28, C.panelLight); ui.sprite('mvart' + look, look, x + 22, y + h / 2 - 32, { scale: 2 }); }
        if (step.who) ui.text(step.who === 'owner' ? p.owner : t(step.who, p), x + left, y + 12, { size: 16, color: C.accent });
        ui.text(text.slice(0, n), x + left, y + (step.who ? 38 : 22), { size: small ? 16 : 18, width: w - left - 24 });
        if (full && !step.seconds && M.time % 1 < 0.6) ui.text('>>', x, y + h - 26, { size: 16, width: w - 16, align: 'right', color: C.accent });
      }
      if (step.fade && step.seconds) { const k = Math.min(1, M.time / step.seconds); ui.box(-4, -4, W + 8, H + 8, '0;0;0', Math.round(step.fade[0] + (step.fade[1] - step.fade[0]) * k)); }
      const skip = ui.button('mvskip', W - 122, small ? 2 : 6, 112, small ? 30 : 36, t('ui.skip'), { size: 14, sound: 'ui.back' });
      if (skip || ui.key(27)) { finish(ctx); return false; }
      const tap = ui.hit(0, 0, W, H) || ui.key(32) || ui.key(13), talk = step.text || step.title;
      let next = tap && full;
      if (tap && !full) M.time = 1e4; // primero enseña el texto entero
      if (step.seconds) next = next || (M.time >= step.seconds && full);
      else if (!talk) next = next || !Object.values(M.actors).some((a) => a.path.length);
      if (!next) return true;
      if (++M.i >= M.steps.length) { finish(ctx); return false; }
      enter(ctx);
      return true;
    },
  };
})();
