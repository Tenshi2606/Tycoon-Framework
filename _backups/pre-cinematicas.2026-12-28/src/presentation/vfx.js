// Efectos visuales definidos con datos: monedas, corazones, polvo, lluvia... Un efecto nuevo es una entrada en "vfx". No afectan a las reglas.
//   sprite, count (ráfaga) o rate (por segundo, para el clima), life, speed, angle: [mínimo, máximo]; angle en grados: 0 derecha, 90 abajo, 270 arriba.
//   gravity, spread (radio en celdas), scale y opacity: [al nacer, al morir], color: 'r;g;b'.
//   text: clave de un texto que sube, con los datos del evento. shake: fuerza del temblor. flash: { color, opacity, seconds }. every: se repite cada tantos segundos (truenos).
// Se une a los eventos en profile.eventVfx: { "Customers.Paid": ["vfx.coins"] }.
(function () {
  'use strict';
  const TF = gdjs.TF, K = TF.camera, MAX = 400;
  TF.contentType('vfx', {
    sprite: 'string?', count: 'number?', rate: 'number?', life: 'range?', speed: 'range?', angle: 'range?', gravity: 'object?', spread: 'number?', scale: 'range?', opacity: 'range?', color: 'string?',
    text: 'string?', textColor: 'string?', shake: 'number?', flash: 'object?', every: 'number?',
  }, 'none');
  const between = ([a, b]) => a + Math.random() * (b - a); // solo es dibujo: no usa el azar de la partida
  const fx = (ctx) => ctx.s.fx || (ctx.s.fx = { list: [], texts: [], shake: 0, flash: null, time: 0, rate: 0, free: [], next: 0 });
  // Celda de un evento: la del dato que tenga posición o la de la entidad que nombre.
  const where = (app, data) => {
    if (typeof data.x === 'number') return [data.x + 0.5, data.y + 0.5];
    for (const k of ['id', 'client', 'station']) {
      const a = data[k] && app.query('Agents.Get', data[k]), o = data[k] && !a && app.query('Building.Get', data[k]);
      if (a) return [a.x + 0.5, a.y];
      if (o) return [o.x + 0.5, o.y + 0.5];
    }
    return null;
  };
  const launch = (f, d, x, y, screen) => {
    if (f.list.length >= MAX) return;
    const a = (between(d.angle || [0, 360]) * Math.PI) / 180, v = between(d.speed || [0, 0]), life = between(d.life || [0.5, 1]);
    f.list.push({ d, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, total: life, screen, slot: f.free.length ? f.free.pop() : f.next++ });
  };

  TF.vfx = {
    // at: [x, y] en celdas, o nada para el centro de la vista
    play(ctx, id, at, params) {
      const d = ctx.rt.content.vfx[id], f = fx(ctx), power = ctx.rt.settings.effects / 100;
      if (!d || !power) return;
      if (d.text && at) f.texts.push({ text: TF.t(d.text, params), x: at[0], y: at[1], left: 1.4, color: d.textColor });
      if (d.shake) f.shake = Math.max(f.shake, d.shake * power);
      if (d.flash) f.flash = Object.assign({ left: d.flash.seconds }, d.flash);
      if (!d.sprite || !at) return;
      const spread = d.spread || 0;
      for (let i = 0; i < Math.ceil((d.count || 1) * power); i++) launch(f, d, at[0] + (Math.random() - 0.5) * 2 * spread, at[1] + (Math.random() - 0.5) * 2 * spread);
    },
    event(ctx, ev) {
      const list = (ctx.rt.profile.eventVfx || {})[ev.type];
      if (list) list.forEach((id) => TF.vfx.play(ctx, id, where(ctx.rt.app, ev.data), ev.data));
    },
    // Desplazamiento de la cámara por el temblor, en píxeles
    offset(ctx) { const n = fx(ctx).shake; return n > 0.3 ? [Math.round((Math.random() - 0.5) * 2 * n), Math.round((Math.random() - 0.5) * 2 * n)] : [0, 0]; },
    // weather: definición del tiempo que hace. covered(x, y): la celda está bajo techo.
    draw(ctx, weather, covered) {
      const { ui, s, dt, rt } = ctx, f = fx(ctx), cam = s.cam, v = K.view(ui), z = cam.zoom, power = rt.settings.effects / 100;
      const step = rt.app.paused ? 0 : dt;
      const w = weather && weather.vfx && rt.content.vfx[weather.vfx];
      f.shake *= Math.pow(0.02, step);
      if (w && w.rate) {
        // Cae desde arriba de la vista; el ritmo crece con el terreno que se ve.
        f.rate += w.rate * power * step;
        for (; f.rate >= 1; f.rate--) {
          const [cx, cy] = K.toCell(cam, ui, v.x - 100 + Math.random() * (v.w + 200), v.y + Math.random() * v.h);
          launch(f, w, cx, cy, true);
        }
      }
      if (w && w.every) { f.time += step; if (f.time > w.every) { f.time = -Math.random() * w.every; const d = Object.assign({}, w); if (d.flash && power) f.flash = Object.assign({ left: d.flash.seconds }, d.flash); if (d.shake) f.shake = d.shake * power; } }
      f.list = f.list.filter((p) => {
        p.life -= step;
        const g = p.d.gravity || {}, t = 1 - p.life / p.total;
        p.vx += (g.x || 0) * step; p.vy += (g.y || 0) * step;
        p.x += (p.vx * step) / 32; p.y += (p.vy * step) / 32;
        if (p.life <= 0) { f.free.push(p.slot); return false; }
        if (p.screen && covered(p.x, p.y)) return true;
        const [px, py] = K.toScreen(cam, ui, p.x, p.y);
        if (px < v.x - 16 || py < v.y - 16 || px > v.x + v.w || py > v.y + v.h) return true;
        const scale = p.d.scale || [1, 1], op = p.d.opacity || [255, 0];
        ui.sprite('fx' + p.slot, p.d.sprite, px, py, { scale: (scale[0] + (scale[1] - scale[0]) * t) * z, opacity: Math.round(op[0] + (op[1] - op[0]) * t), color: p.d.color });
        return true;
      });
      f.texts = f.texts.filter((o) => {
        o.left -= step;
        o.y -= step * 0.6;
        const [px, py] = K.toScreen(cam, ui, o.x, o.y);
        ui.text(o.text, px - 80, py - 40, { size: 18, width: 160, align: 'center', color: o.color || TF.theme.good });
        return o.left > 0;
      });
      if (weather && weather.tint) ui.box(v.x, v.y, v.w, v.h, weather.tint, weather.tintOpacity || 40);
      if (f.flash) {
        ui.box(v.x, v.y, v.w, v.h, f.flash.color, Math.round(f.flash.opacity * Math.max(0, f.flash.left / f.flash.seconds) * power));
        if ((f.flash.left -= step) <= 0) f.flash = null;
      }
    },
  };
})();
