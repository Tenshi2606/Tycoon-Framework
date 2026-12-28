// El local: dibujo del mundo y uso del ratón sobre él. Aquí no hay reglas del negocio.
//   Con el dedo, colocar y mover se hacen en dos pasos: tocar el sitio (tool.at) y confirmar. Los muros se pintan arrastrando.
//   s.tool = lo que se tiene en la mano: { kind: 'place', def, rot } | { kind: 'move', id, def, rot } | { kind: 'zone', id } | { kind: 'sell' }
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view, K = TF.camera;
  const ZONES = ['108;151;207', '232;163;61', '111;182;95', '224;112;90', '138;111;160', '249;213;110'];
  // joined: "x,y" de los muros; uno con otro justo debajo se ve desde arriba.
  // open: una puerta por la que pasa alguien.
  const art = (o, defs, joined, open) => o.def + (defs[o.def].opens && !open ? '.closed' : '') + (o.rot && defs[o.def].rotates ? '.side' : joined && defs[o.def].joins && joined[o.x + ',' + (o.y + 1)] ? '.top' : '');

  Object.assign(TF.venue, {
    // Límites de la cámara: el local y todo lo que se puede comprar.
    bounds(ctx) {
      const app = ctx.rt.app, areas = ctx.rt.content.areas || {};
      const all = app.query('World.Rects').concat(app.isActive('Expansion') ? Object.keys(areas).map((id) => areas[id].rect) : []);
      return [Math.min(...all.map((r) => r[0])), Math.min(...all.map((r) => r[1])), Math.max(...all.map((r) => r[0] + r[2])), Math.max(...all.map((r) => r[1] + r[3]))];
    },

    draw(ctx) {
      const { ui, s, rt } = ctx, app = rt.app, cam = s.cam, z = cam.zoom, CELL = K.cell(cam), v = K.view(ui), defs = rt.content.placeables;
      const at = (x, y) => K.toScreen(cam, ui, x, y);
      const tile = (key, asset, x, y, opts) => {
        const [px, py] = at(x, y);
        if (px > v.x + v.w || py > v.y + v.h || px + CELL < v.x || py + CELL < v.y) return;
        ui.sprite(key, asset, px, py, Object.assign({ scale: z }, opts));
      };
      // Losetas: un poco más grandes si el zoom no es exacto, para que no se vean rendijas.
      const slab = (key, asset, x, y, opts) => tile(key, asset, x, y, Object.assign({ scale: Math.ceil(CELL) / 32 }, opts));
      const styles = rt.content.styles || {}, info = app.isActive('Company') ? app.query('Company.Info') : { styles: {} };
      const look = (kind, asset) => styles[info.styles[kind]] || { asset }, FLOOR = look('floor', 'tile.floor'), WALL = look('wall', 'tile.wall');
      const outdoor = (x, y) => app.isActive('Expansion') && app.query('Expansion.Outdoor', [x, y]);
      const floor = ([rx, ry, w, h], opts) => {
        for (let y = ry; y < ry + h; y++) for (let x = rx; x < rx + w; x++) {
          const f = outdoor(x, y) ? { asset: 'tile.tiles', color: '185;175;165' } : FLOOR;
          slab('f' + x + ',' + y, f.asset + ((x + y) % 2 ? '_b' : '_a'), x, y, Object.assign({ color: f.color }, opts));
        }
      };
      ui.box(v.x, v.y, v.w, v.h, '36;44;48');
      // Alrededor del local, del color de la estación
      const season = app.isActive('Weather') && (rt.content.seasons || {})[app.query('Weather.Season')], [gx, gy] = K.toCell(cam, ui, v.x, v.y).map((n) => Math.floor(n / 4) * 4);
      for (let y = gy; at(0, y)[1] < v.y + v.h; y += 4) for (let x = gx; at(x, 0)[0] < v.x + v.w; x += 4) { const [px, py] = at(x, y); ui.sprite('g' + (x - gx) + ',' + (y - gy), 'tile.ground', px, py, { scale: z, color: (season && season.ground) || '120;130;120' }); }
      const rects = app.query('World.Rects'), door = app.query('World.Door');
      TF.scenery.draw(ctx, at, v);
      TF.shell.street(ctx, at, v);
      rects.forEach((r) => floor(r));
      TF.shell.draw(ctx, at, WALL, outdoor);
      tile('door', 'tile.door', door[0], door[1]);
      if (info.name) {
        // Rótulo del negocio sobre la pared
        const [rx, ry, rw] = rects[0], [px, py] = at(rx + rw / 2, ry - 2), w = info.name.length * 9 * z + 34 * z;
        ui.box(px - w / 2, py + 8 * z, w, 22 * z, C.dark);
        if (info.logo) ui.sprite('sign', info.logo, px - w / 2 + 5 * z, py + 11 * z, { scale: z });
        ui.text(info.name, px - w / 2 + 26 * z, py + 12 * z, { size: Math.round(14 * z), color: C.accent });
      }
      if (s.tab === 'local' && app.isActive('Expansion')) {
        app.query('Expansion.ForSale').forEach((id) => {
          const def = rt.content.areas[id], [px, py] = at(def.rect[0], def.rect[1]);
          floor(def.rect, { opacity: 80 });
          ui.text(t(id) + '\n' + t('ui.for_sale', { n: def.price }), px, py + (def.rect[3] * CELL) / 2 - 16, { size: 16, width: def.rect[2] * CELL, align: 'center', color: C.accent });
        });
      }

      if (s.tool && s.tool.kind !== 'zone') TF.venue.grid(ctx, rects, at);

      const things = [], held = s.tool && s.tool.kind === 'move' ? s.tool.id : 0;
      const jobs = {}, staff = {}, joined = {}, owner = app.isActive('Owner') ? app.query('Owner.Id') : 0;
      if (app.isActive('Employees')) app.query('Employees.List').forEach((e) => { jobs[e.id] = e.job; staff[e.id] = e; });
      app.query('Building.Objects').forEach((o) => { if (defs[o.def].joins) joined[o.x + ',' + o.y] = true; });
      app.query('Building.Objects').forEach((o) => {
        const d = defs[o.def], [w, h] = o.rot ? [d.size[1], d.size[0]] : d.size, [px, py] = at(o.x, o.y), open = d.opens && TF.shell.near(ctx, o.x, o.y, 1.1);
        // Una puerta cerrada tapa como un muro; abierta, se pasa por encima.
        things.push({ y: d.walkable && (!d.opens || open) ? o.y - 0.9 : o.y + h - 0.1, draw() {
          if (d.station || d.storage || d.rest) ui.box(px + 2 * z, py + h * CELL - 2 * z, w * CELL - 4 * z, 5 * z, '0;0;0', 45); // sombra
          ui.sprite('o' + o.id, art(o, defs, joined, open), px, py, { scale: z, color: s.selected === o.id ? '255;210;120' : undefined, opacity: held === o.id ? 90 : 255 });
        } });
      });
      app.query('Agents.List').forEach((a) => {
        const [px, py] = at(a.x, a.y - 0.25), carry = jobs[a.id] && jobs[a.id].carry;
        things.push({
          y: a.y + 1,
          draw() {
            ui.sprite('a' + a.id, a.look + (a.path.length ? '.walk' : '.idle'), px, py, { scale: z, flip: a.flip });
            if (a.id === owner) ui.text(staff[a.id].name || t('ui.you'), px - 40, py + CELL + 2, { size: 12, width: CELL + 80, align: 'center', color: C.accent });
            if (staff[a.id] && staff[a.id].energy < 25) ui.sprite('tired' + a.id, 'icon.energy', px + CELL - 8 * z, py, { scale: z / 2 });
            if (carry) ui.sprite('c' + a.id, carry, px + CELL / 4, py - CELL * 0.35, { scale: z });
          },
        });
      });
      app.query('Customers.List').forEach((c) => {
        const a = c.person && app.query('Agents.Get', c.id);
        if (!a) return;
        const [px, py] = at(a.x, a.y - 0.25);
        things.push({ y: a.y + 1.01, draw: () => ui.text(app.query('Regulars.Get', c.person) ? app.query('Regulars.Get', c.person).name : '', px - 40, py + CELL + 2, { size: 11, width: CELL + 80, align: 'center', color: '244;150;170' }) });
      });
      TF.movie.actors(s).forEach((a) => {
        const [px, py] = at(a.x, a.y - 0.25);
        things.push({ y: a.y + 1, draw: () => ui.sprite(a.key, a.look + (a.path.length ? '.walk' : '.idle'), px, py, { scale: z, flip: a.flip }) });
      });
      TF.shell.walkers(ctx, things, at);
      things.sort((a, b) => a.y - b.y).forEach((o) => o.draw());
      TF.lights.draw(ctx); // lo que viene después (avisos y barras) no se oscurece

      if (app.isActive('Cleaning')) app.query('Cleaning.Dirty').forEach((d) => tile('d' + d.x + ',' + d.y, 'icon.dirt', d.x + 0.25, d.y + 0.2));
      if (app.isActive('Suppliers')) {
        const boxes = app.query('Suppliers.Boxes').filter((b) => !b.left && !b.carried);
        boxes.slice(0, 3).forEach((b, i) => tile('box' + b.id, 'icon.box', door[0] + 0.25, door[1] + 0.3 - i * 0.3));
      }
      app.query('Production.Jobs').forEach((j) => {
        const o = app.query('Building.Get', j.station);
        if (!o) return;
        const [px, py] = at(o.x, o.y);
        if (j.left > 0) ui.bar(px + 2 * z, py - 6 * z, CELL - 4 * z, 5 * z, 1 - j.left / j.total, C.accent);
        else ui.sprite('done' + j.ref, j.recipe, px + 8 * z, py - 14 * z, { scale: z });
      });
      app.query('Customers.List').forEach((c) => {
        if (c.status !== 'waiting' && c.status !== 'consuming') return;
        const a = app.query('Agents.Get', c.id), [ax, ay] = at(a.x, a.y), x = ax + CELL / 2 - 10 * z, y = ay - 31 * z;
        ui.box(x, y, 20 * z, 23 * z, C.text);
        ui.sprite('b' + c.id, c.recipe, x + 2 * z, y + z, { scale: z, opacity: c.status === 'consuming' ? 130 : 255 });
        if (c.status === 'waiting') ui.bar(x + 1.5 * z, y + 18 * z, 17 * z, 4 * z, c.left / c.total, c.left / c.total < 0.35 ? C.bad : C.good);
      });
      TF.vfx.draw(ctx, app.isActive('Weather') ? app.query('Weather.Def') : null, (x, y) => app.query('World.Inside', [Math.floor(x), Math.floor(y)]) && !outdoor(Math.floor(x), Math.floor(y)));
      if (s.tab === 'staff' && app.isActive('Employees')) {
        app.query('Employees.List').forEach((e, i) => {
          const a = app.query('Agents.Get', e.id), [px, py] = at(a.x, a.y);
          ui.box(px + CELL / 2 - 6, py + CELL - 4, 12, 12, TF.venue.zoneColor(i));
          if (e.zone) { const [zx, zy] = at(e.zone[0], e.zone[1]); ui.box(zx, zy, e.zone[2] * CELL, e.zone[3] * CELL, TF.venue.zoneColor(i), s.tool && s.tool.id === e.id ? 40 : 70); }
        });
      }
    },
    // Cuadrícula, solo mientras se construye
    grid({ ui }, rects, at) {
      rects.forEach(([rx, ry, w, h]) => {
        const [x0, y0] = at(rx, ry), [x1, y1] = at(rx + w, ry + h);
        for (let x = rx; x <= rx + w; x++) ui.box(at(x, ry)[0], y0, 1, y1 - y0, '255;255;255', 45);
        for (let y = ry; y <= ry + h; y++) ui.box(x0, at(rx, y)[1], x1 - x0, 1, '255;255;255', 45);
      });
    },
    // Dónde queda lo que se tiene en la mano: centrado en el puntero y, cerca de un borde, pegado a él.
    anchor(ctx, tool, [fx, fy]) {
      const { rt } = ctx, app = rt.app, def = rt.content.placeables[tool.def], [w, h] = tool.rot && def.rotates ? [def.size[1], def.size[0]] : def.size;
      const x = Math.round(fx - w / 2), y = Math.round(fy - h / 2), reach = Math.max(w, h);
      const fits = (ax, ay) => app.query('Building.Footprint', { def: tool.def, x: ax, y: ay, rot: tool.rot }).every((c) => app.query('World.Inside', c));
      if (fits(x, y)) return [x, y];
      let best = null, least = Infinity;
      for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < least && fits(x + dx, y + dy)) { best = [x + dx, y + dy]; least = d; }
      }
      return best || [x, y];
    },
    // ¿Esta herramienta se confirma con un botón?
    confirms: ({ ui, s, rt }) => ui.touch && !!s.tool && (s.tool.kind === 'move' || (s.tool.kind === 'place' && !rt.content.placeables[s.tool.def].joins)),
    // Pone o mueve lo que se tiene en la mano. Devuelve true si se pudo.
    apply(ctx, x, y) {
      const { s } = ctx, tool = s.tool;
      if (tool.kind === 'place') return V.act(ctx, 'Building.Place', { def: tool.def, x, y, rot: tool.rot }).ok;
      const ok = V.act(ctx, 'Building.Move', { id: tool.id, x, y, rot: tool.rot }).ok;
      if (ok) s.tool = null;
      return ok;
    },
    // Botones de lo que se tiene en la mano: sirven sin teclado ni botón derecho.
    toolbar(ctx) {
      const { ui, s, rt } = ctx, tool = s.tool;
      if (!tool) return;
      const confirm = TF.venue.confirms(ctx) && tool.at, turns = tool.def && rt.content.placeables[tool.def].rotates;
      const list = [confirm && ['place_here', C.good, () => TF.venue.apply(ctx, tool.at[0], tool.at[1])], turns && ['turn', undefined, () => { tool.rot = tool.rot ? 0 : 1; }], ['cancel', C.bad, () => { s.tool = null; s.selected = 0; }]].filter(Boolean);
      const w = 118, v = K.view(ui), x = v.x + v.w / 2 - (list.length * w) / 2;
      list.forEach(([id, color, fn], i) => { if (ui.button('tool' + id, x + i * w, v.y + v.h - 50, w - 6, 42, t('ui.' + id), { color, size: 15 })) fn(); });
    },
    zoneColor: (i) => ZONES[i % ZONES.length],

    // Dibuja lo que se va a colocar en esa celda. Devuelve true si cabe.
    ghost(ctx, [x, y]) {
      const { ui, s, rt } = ctx, app = rt.app, tool = s.tool, CELL = K.cell(s.cam);
      const spot = { def: tool.def, x, y, rot: tool.rot, id: tool.id }, key = JSON.stringify(spot) + app.query('World.Rev');
      if (!s.check || s.check.key !== key) s.check = { key, ...app.query('Building.Check', spot) };
      const { code, seats } = s.check, free = code === 'OK';
      app.query('Building.Footprint', spot).forEach(([cx, cy]) => {
        const who = app.query('World.At', [cx, cy]), ok = app.query('World.Inside', [cx, cy]) && (!who || who === tool.id) && code !== 'ERR_BLOCKS_PATH', [px, py] = K.toScreen(s.cam, ui, cx, cy);
        ui.box(px, py, CELL, CELL, ok ? C.good : C.bad, 120);
      });
      // Un asiento contra la pared o contra otro mueble se queda sin usar: se marca antes de colocar.
      seats.filter((q) => !q.ok).forEach((q) => { const [px, py] = K.toScreen(s.cam, ui, q.x, q.y); ui.box(px + CELL * 0.1, py + CELL * 0.1, CELL * 0.8, CELL * 0.8, C.accent, 190); });
      if (!free) ui.tip(t('error.' + code)); else if (seats.some((q) => !q.ok)) ui.tip(t('ui.tip.seat_unused', { n: seats.filter((q) => !q.ok).length }));
      const [px, py] = K.toScreen(s.cam, ui, x, y);
      ui.sprite('ghost', art(tool, rt.content.placeables), px, py, { scale: s.cam.zoom, opacity: free ? 200 : 110 });
      return free;
    },
    // Ayuda sobre lo que hay bajo el ratón
    describe(ctx, x, y) {
      const { rt } = ctx, app = rt.app, near = (id) => { const a = app.query('Agents.Get', id); return Math.round(a.x) === x && Math.round(a.y) === y; };
      const c = app.query('Customers.List').find((q) => near(q.id));
      const known = c && c.person && app.query('Regulars.Get', c.person);
      if (c) return (known ? known.name + ' (' + t('ui.regular') + ')' : t(c.type)) + '\n' + t('ui.state.' + c.status) + (c.recipe ? ': ' + t(c.recipe) : '');
      const e = app.isActive('Employees') && app.query('Employees.List').find((q) => near(q.id));
      if (e) return (e.name || t(e.type)) + '\n' + (e.job ? t('task.' + e.job.task) : t('ui.idle')) + '\n' + t('ui.energy', { n: Math.round(e.energy) }) + (rt.content.employees[e.type].owner ? '' : '\n' + t('ui.mood', { n: Math.round(e.mood) })) + (e.traits.length ? '\n' + e.traits.map((id) => t(id)).join(', ') : '');
      if (app.isActive('Cleaning') && app.query('Cleaning.IsDirty', [x, y])) return t('ui.dirty');
      const o = app.query('Building.Get', app.query('World.At', [x, y]));
      return o ? t(o.def) : '';
    },

    // inView: el ratón está sobre el local y no sobre un panel.
    input(ctx, inView) {
      const { ui, s, rt } = ctx, app = rt.app, CELL = K.cell(s.cam), press = s.press;
      // El clic derecho suelta antes de leer lo que se tiene en la mano: si no, se dibujaría algo que ya no está.
      if (ui.rightReleased && press && press.right && !press.moved) { s.tool = null; s.selected = 0; }
      const tool = s.tool, confirm = TF.venue.confirms(ctx);
      if (confirm && !tool.at) { const v = K.view(ui); tool.at = TF.venue.anchor(ctx, tool, K.toCell(s.cam, ui, v.x + v.w / 2, v.y + v.h / 2)); }
      if (!confirm && tool) tool.at = null;
      const cell = K.toCell(s.cam, ui, ui.mouseX, ui.mouseY).map(Math.floor), [x, y] = cell;
      const click = ui.clicked && press && !press.right && (!press.moved || (tool && tool.kind !== 'place' && !confirm)) && !(ui.touch && !tool && ui.hold > 0.5); // mantener el dedo solo enseña la ayuda
      if (!ui.down && !ui.right) s.press = null;
      if (ui.enabled && tool && ui.key(82)) tool.rot = tool.rot ? 0 : 1; // R
      if (ui.enabled && ui.key(90) && ui.held(17) && app.query('Building.CanUndo')) V.act(ctx, 'Building.Undo'); // Ctrl+Z
      if (confirm && ui.enabled) {
        if (click && inView) tool.at = TF.venue.anchor(ctx, tool, K.toCell(s.cam, ui, ui.mouseX, ui.mouseY));
        TF.venue.ghost(ctx, tool.at);
        return;
      }
      if (!ui.enabled || !inView) return;

      if (tool && tool.kind === 'zone') {
        const from = press && !press.right ? K.toCell(s.cam, ui, press.x, press.y).map(Math.floor) : cell;
        const zone = [Math.min(from[0], x), Math.min(from[1], y), Math.abs(from[0] - x) + 1, Math.abs(from[1] - y) + 1];
        const [px, py] = K.toScreen(s.cam, ui, zone[0], zone[1]);
        ui.box(px, py, zone[2] * CELL, zone[3] * CELL, C.accent, 110);
        if (click) { V.act(ctx, 'Employees.SetZone', { id: tool.id, zone: press.moved ? zone : null }); s.tool = null; }
        return;
      }
      if (tool && tool.kind === 'sell') {
        const id = app.query('World.At', cell), [px, py] = K.toScreen(s.cam, ui, x, y);
        ui.box(px, py, CELL, CELL, C.bad, id ? 170 : 80);
        if (id && !press && !ui.clicked) ui.tip(t('ui.sell', { n: app.query('Building.Value', id) }));
        if (id && ui.down && press && !press.right) V.act(ctx, 'Building.Remove', { id });
        return;
      }
      if (tool) {
        const spot = TF.venue.anchor(ctx, tool, K.toCell(s.cam, ui, ui.mouseX, ui.mouseY)), free = TF.venue.ghost(ctx, spot);
        if (tool.kind === 'move') { if (click) TF.venue.apply(ctx, spot[0], spot[1]); return; }
        // Mantener pulsado y arrastrar coloca varias piezas seguidas, sin huecos aunque se mueva deprisa.
        if ((!ui.down && !ui.clicked) || !press || press.right) { tool.last = null; return; }
        const from = tool.last || spot, steps = Math.max(Math.abs(spot[0] - from[0]), Math.abs(spot[1] - from[1]));
        if (!tool.last) TF.venue.apply(ctx, spot[0], spot[1]);
        for (let i = 1; i <= steps; i++) {
          const next = [0, 1].map((k) => Math.round(from[k] + ((spot[k] - from[k]) * i) / steps));
          if (i < steps ? TF.venue.ghost(ctx, next) : free) TF.venue.apply(ctx, next[0], next[1]);
        }
        tool.last = spot;
        return;
      }
      if (!click) { const hint = (ui.touch ? ui.down && !(press && press.moved) : !ui.down) && TF.venue.describe(ctx, x, y); if (hint) ui.tip(hint); return; }
      if (s.tab === 'build' && !app.query('Building.Locked')) { s.selected = app.query('World.At', cell); return; }
      const door = app.query('World.Door');
      if (app.isActive('Suppliers') && x === door[0] && y === door[1]) { TF.venue.storeBoxes(ctx); return; }
      if (app.isActive('Cleaning') && app.query('Cleaning.IsDirty', cell)) { V.order(ctx, 'clean', x + ',' + y, 'Cleaning.Clean', { x, y }); return; }
      // Pulsar a un cliente hace el siguiente paso de su pedido.
      const c = app.query('Customers.List').find((q) => q.order && q.seat && q.seat.x === x && q.seat.y === y);
      const order = c && app.query('Orders.Get', c.order);
      if (order) V.nextStep(ctx, order);
      else if (app.isActive('Owner') && app.query('Owner.Id') && !app.query('World.Blocked', cell)) V.act(ctx, 'Owner.Walk', { x, y });
    },
    storeBoxes(ctx) {
      const app = ctx.rt.app;
      app.query('Suppliers.Boxes').filter((b) => !b.left && !b.carried).every((b) => V.order(ctx, 'restock', b.id, 'Suppliers.Store', { id: b.id }).ok);
    },
  });
})();
