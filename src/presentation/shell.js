// El edificio y la calle: muros que cierran el local, puerta que se abre sola, acera y gente que pasa. Solo es dibujo: el paso lo decide World.
// Los muros salen del terreno: al comprar una ampliación se rehacen solos. Con "outdoor" se dibuja una valla en vez de un muro.
(function () {
  'use strict';
  const TF = gdjs.TF, K = TF.camera, THICK = 10; // grosor de los muros laterales, en píxeles del dibujo
  // Bordes del terreno: [{ x, y, side: 'top' | 'left' | 'right' | 'bottom', outdoor, door }]. Se recalculan al cambiar el terreno.
  const edges = function (app, s, outdoor) {
    const rects = app.query('World.Rects'), key = JSON.stringify(rects);
    if (s.shell && s.shell.key === key) return s.shell.list;
    const list = [], [dx, dy] = app.query('World.Door'), out = app.query('World.Street') || [0, 0];
    const inside = (x, y) => app.query('World.Inside', [x, y]);
    rects.forEach(([rx, ry, w, h]) => {
      for (let y = ry; y < ry + h; y++) for (let x = rx; x < rx + w; x++) [['top', 0, -1], ['left', -1, 0], ['right', 1, 0], ['bottom', 0, 1]].forEach(([side, ox, oy]) => {
        const edge = !inside(x + ox, y + oy);
        // Donde acaba lo cubierto y empieza la terraza solo hay un umbral.
        if (edge || (!outdoor(x, y) && outdoor(x + ox, y + oy))) list.push({ x, y, side, edge, outdoor: outdoor(x, y), door: x === dx && y === dy && ox === out[0] && oy === out[1] });
      });
    });
    // Qué celdas tienen muro arriba o abajo, para las esquinas: se busca aquí una vez y no en cada fotograma.
    const has = (side, e) => list.some((o) => o.side === side && o.edge && !o.outdoor && o.x === e.x && o.y === e.y);
    list.forEach((e) => { e.up = has('top', e); e.down = has('bottom', e); });
    s.shell = { key, list };
    return list;
  };

  TF.shell = {
    // Acera y suelo de la calle. Va debajo de todo.
    street(ctx, at, view) {
      const { ui, s, rt } = ctx, d = rt.app.query('World.Street'), z = s.cam.zoom, CELL = 32 * z;
      if (!d) return;
      const [dx, dy] = rt.app.query('World.Door'), [ex, ey] = rt.app.query('World.Entry');
      const slab = (x, y) => { const [px, py] = at(x, y); if (px < view.x + view.w && py < view.y + view.h && px + CELL > view.x && py + CELL > view.y) ui.sprite('st' + (((x % 64) + 64) % 64) + ',' + (((y % 64) + 64) % 64), 'tile.path', px, py, { scale: Math.ceil(CELL) / 32 }); };
      const [x0, y0] = K.toCell(s.cam, ui, view.x, view.y).map(Math.floor), [x1, y1] = K.toCell(s.cam, ui, view.x + view.w, view.y + view.h).map(Math.floor);
      for (let i = 1; i < Math.abs(ex - dx + ey - dy); i++) slab(dx + d[0] * i, dy + d[1] * i);
      for (let k = 0; k < 2; k++) {
        if (d[0]) for (let y = y0; y <= y1; y++) slab(ex + d[0] * k, y);
        else for (let x = x0; x <= x1; x++) slab(x, ey + d[1] * k);
      }
    },
    draw(ctx, at, WALL, outdoor) {
      const { ui, s, rt } = ctx, app = rt.app, z = s.cam.zoom, w = THICK * z, one = Math.ceil(32 * z) / 32, color = WALL.trim || WALL.color, view = K.view(ui);
      const sky = app.isActive('Lighting') ? app.query('Lighting.Sky') : null;
      const seen = (px, py) => px < view.x + view.w + 40 && py < view.y + view.h + 40 && px > view.x - 60 * z && py > view.y - 60 * z;
      const list = edges(app, s, outdoor), open = TF.shell.open(ctx);
      list.forEach((e) => {
        const [px, py] = at(e.x, e.y), k = e.side + e.x + ',' + e.y, C32 = 32 * z;
        if (!seen(px, py)) return;
        if (!e.edge) { // umbral con la terraza
          const side = e.side === 'left' || e.side === 'right';
          ui.box(px + (e.side === 'right' ? C32 - 3 * z : 0), py + (e.side === 'bottom' ? C32 - 3 * z : 0), side ? 3 * z : C32, side ? C32 : 3 * z, '90;62;48');
          return;
        }
        if (e.outdoor) {
          if (e.side === 'top') ui.sprite(k, 'placeable.fence', px, py - 29 * z, { scale: one });
          else if (e.side === 'bottom') ui.sprite(k, 'placeable.fence', px, py + 23 * z, { scale: one });
          else ui.sprite(k, 'tile.fence_side', e.side === 'left' ? px - 6 * z : px + C32, py, { scale: one });
          return;
        }
        if (e.side === 'top') {
          ui.sprite(k, WALL.asset, px, py - C32, { scale: one, color: WALL.color });
          if (e.door) ui.sprite(k + 'd', 'tile.door_front' + (open ? '_open' : ''), px, py - C32, { scale: one });
          else if (e.x % 4 === 2) ui.sprite(k + 'v', 'tile.window', px, py - C32, { scale: one, color: sky ? sky.color.map((v) => Math.round(v * (0.35 + 0.65 * Math.min(1, sky.level)))).join(';') : undefined });
          ui.box(px, py, C32, 5 * z, '0;0;0', 55); // sombra que da la pared
          return;
        }
        if (e.side === 'bottom') { ui.sprite(k, e.door ? 'tile.door_low' + (open ? '_open' : '') : 'tile.wall_low', px, py + C32, { scale: one, color: e.door ? undefined : color }); return; }
        const left = e.side === 'left', wx = left ? px - w : px + C32;
        if (e.door) {
          // Cerrada, sigue la línea del muro; abierta, gira hacia la calle.
          if (open) ui.sprite(k, 'tile.door_side_open', left ? px - 28 * z : px + C32, py - 4 * z, { scale: one, flip: !left });
          else ui.sprite(k, 'tile.door_side', wx, py, { scale: one, flip: !left });
          return;
        }
        ui.sprite(k, 'tile.wall_side', wx, py, { scale: one, color, flip: !left });
        // Esquinas: arriba tapa el canto de la pared del fondo y abajo une con el muro bajo.
        if (e.up) ui.sprite(k + 't', 'tile.wall_side', wx, py - C32, { scale: one, color, flip: !left });
        if (e.down) ui.sprite(k + 'b', 'tile.wall_corner', wx, py + C32, { scale: one, color });
      });
    },
    // ¿Hay alguien pasando por la entrada? Suena al abrirse.
    open(ctx) {
      const { s, rt, scene } = ctx, app = rt.app, d = app.query('World.Street');
      if (!d) return false;
      const [x, y] = app.query('World.Door'), at = [x + d[0], y + d[1]];
      const now = TF.shell.near(ctx, at[0], at[1], 0.95);
      if (now && !s.doorOpen && rt.profile.doorSound) TF.audio.play(scene, rt.profile.doorSound);
      s.doorOpen = now;
      return now;
    },
    near: (ctx, x, y, r) => ctx.rt.app.query('Agents.List').concat(TF.movie.actors(ctx.s)).some((a) => a.path.length && Math.abs(a.x - x) < r && Math.abs(a.y - y) < r),
    // Gente que pasa por la acera sin entrar. Se añaden a la lista de cosas que se dibujan por orden.
    walkers(ctx, things, at) {
      const { ui, s, rt, dt } = ctx, app = rt.app, d = app.query('World.Street'), looks = Object.keys(rt.content.customers || {});
      if (!d || !looks.length || !rt.settings.effects) return;
      const W = s.walkers || (s.walkers = { list: [], next: 2, id: 0 }), step = app.paused && !s.movie ? 0 : dt, [ex, ey] = app.query('World.Entry');
      const rects = app.query('World.Rects'), axis = d[0] ? 1 : 0, from = Math.min(...rects.map((r) => r[axis])) - 6, to = Math.max(...rects.map((r) => r[axis] + r[axis + 2])) + 6;
      if ((W.next -= step) <= 0) {
        W.next = 3 + Math.random() * 6;
        const back = Math.random() < 0.5;
        if (W.list.length < 4) W.list.push({ id: W.id++ % 8, look: looks[Math.floor(Math.random() * looks.length)], at: back ? to : from, way: back ? -1 : 1, speed: 1.4 + Math.random() });
      }
      W.list = W.list.filter((o) => {
        o.at += o.way * o.speed * step;
        const x = d[0] ? ex + d[0] : o.at, y = d[0] ? o.at : ey + d[1], [px, py] = at(x, y - 0.25);
        things.push({ y: y + 1, draw: () => ui.sprite('wk' + o.id, o.look + '.walk', px, py, { scale: s.cam.zoom, flip: !d[0] && o.way < 0 }) });
        return o.at >= from && o.at <= to;
      });
    },
  };
})();
