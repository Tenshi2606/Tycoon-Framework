// Piezas comunes de la pantalla de juego: medidas, avisos, formatos y listas.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme;
  const V = Object.assign(TF.view, {
    // Medidas según la pantalla; se llama al empezar cada fotograma. s.open: el panel lateral está abierto.
    layout({ ui, s }) {
      const side = s.open && !s.movie ? 256 : 0;
      if (s.side !== undefined && side !== s.side) s.cam.x += (s.side - side) / 2 / s.cam.zoom; // el local no salta al abrir o cerrar el panel
      s.side = V.SIDE = side;
      V.TOP = s.movie ? 0 : 48;
      V.BOTTOM = s.movie ? 0 : ui.compact ? 58 : 80;
    },
    TOP: 48, SIDE: 256, BOTTOM: 80, WIDTH: 232, // WIDTH: ancho útil de un panel
    money: (n) => t('ui.money', { n: Math.round(n) }),
    sum: (map) => Object.values(map).reduce((a, b) => a + b, 0),
    // Los avisos duran unos segundos; los últimos se pueden releer en Pausa > Avisos.
    toast(ctx, text, bad) {
      const { s, rt } = ctx, app = rt.app;
      s.log.unshift({ text, bad, day: app.query('Clock.Day'), minute: app.query('Business.Phase') === 'closed' ? -1 : app.query('Clock.Minute') });
      if (s.log.length > 40) s.log.pop();
      s.toasts.push({ text, bad, left: 3 }); if (s.toasts.length > 4) s.toasts.shift();
    },
    clock: (minute) => { const n = Math.floor(minute) % 1440; return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); },
    // "Limones x2, Azúcar x1"
    amounts: (map) => Object.keys(map).map((id) => t(id) + ' x' + map[id]).join(', '),
    missing: (ctx, recipe) => V.amounts(ctx.rt.app.query('Production.Missing', recipe)),
    // Lo que habría que comprar para tener al menos esas unidades de cada producto: [id, ...], un pack por entrada
    shopping(app, content, want) {
      const list = [];
      Object.keys(want).forEach((id) => { for (let n = app.query('Inventory.Count', id) + app.query('Suppliers.Incoming', id); n < want[id]; n += content.items[id].pack) list.push(id); });
      return list;
    },
    // Compra una lista de shopping hasta donde alcance el dinero o el sitio.
    buy(ctx, list) { if (list.every((item) => V.act(ctx, 'Suppliers.Buy', { item }).ok)) V.toast(ctx, t('ui.bought', { n: list.length })); },
    // Ejecuta un command y avisa si no se pudo.
    act(ctx, name, args) {
      const r = ctx.rt.app.call(name, args);
      if (!r.ok) { V.toast(ctx, t('error.' + r.code), true); TF.audio.play(ctx.scene, 'ui.denied'); }
      return r;
    },
    // Una orden del jugador: con Owner la hace un personaje; sin él, se hace al momento.
    order(ctx, task, ref, name, args) {
      return ctx.rt.app.isActive('Owner') ? V.act(ctx, 'Owner.Order', { task, ref }) : V.act(ctx, name, args);
    },
    // Siguiente paso de un pedido que pulsa el jugador.
    nextStep(ctx, order) {
      const code = order.status === 'pending' ? ctx.rt.app.query('Production.CanStart', order.recipe) : 'OK';
      if (code !== 'OK' && code !== 'ERR_STATION_BUSY') { V.toast(ctx, code === 'ERR_NO_STOCK' ? t('ui.missing', { list: V.missing(ctx, order.recipe) }) : t('error.' + code), true); return; }
      if (order.status === 'pending') V.order(ctx, 'prepare', order.id, 'Orders.Prepare', { id: order.id });
      else if (order.status === 'ready') V.order(ctx, 'serve', order.id, 'Orders.Serve', { id: order.id });
    },
    // ¿Hay alguien con ese encargo pendiente?
    assigned: (app, ref) => app.isActive('Employees') && app.query('Employees.List').some((e) => (e.job && e.job.own && e.job.ref === ref) || e.queue.some((q) => q.ref === ref)),
    // Lo que cambia una decisión de un suceso, en una línea
    outcome: (o) => [o.cash && (o.cash > 0 ? '+' : '-') + V.money(Math.abs(o.cash)), o.reputation && (o.reputation > 0 ? '+' : '') + o.reputation + ' ' + t('ui.reputation'), o.xp && '+' + o.xp + ' XP',
      o.effects && V.effects(o.effects).split('\n').join(', ') + ' (' + t('ui.days', { n: o.days || 1 }) + ')'].filter(Boolean).join(', ') || t('ui.no_effect'),
    // { "customers.rate": 0.15 } -> "+15 % clientes"
    effects: (map) => Object.keys(map).map((id) => (map[id] < 0 ? '' : '+') + (TF.stats[id] === 'percent' ? Math.round(map[id] * 100) + '%' : map[id]) + ' ' + t('stat.' + id)).join('\n'),
    // Lista por páginas. row(id, y) dibuja una fila.
    // perPage: filas como mucho; si la pantalla es baja, las que quepan. reserve: píxeles que hay que dejar libres abajo.
    pages({ ui, s }, x, y, ids, most, height, row, reserve) {
      const room = ui.height - 6 - (reserve || 0) - y, perPage = Math.max(1, Math.min(most, Math.floor((ids.length * height <= room + 6 ? room + 6 : room - 34) / height)));
      const last = Math.max(0, Math.ceil(ids.length / perPage) - 1), page = Math.min(s.page, last);
      ids.slice(page * perPage, (page + 1) * perPage).forEach((id, i) => row(id, y + i * height, i));
      if (last < 1) return;
      const bottom = y + perPage * height;
      if (ui.button('prev', x, bottom, 72, 32, '<', { disabled: page === 0 })) s.page = page - 1;
      ui.text(page + 1 + '/' + (last + 1), x + 76, bottom + 8, { width: 80, align: 'center' });
      if (ui.button('next', x + 160, bottom, 72, 32, '>', { disabled: page === last })) s.page = page + 1;
    },
    // Filtros o subpestañas, en filas de dos. items: [[id, texto]]. Devuelve el elegido; cada panel recuerda el suyo.
    choice({ ui, s }, x, y, name, items) {
      const now = s.choices[name] || items[0][0];
      items.forEach(([id, label], i) => {
        if (ui.button(name + id, x + (i % 2) * 118, y + Math.floor(i / 2) * 34, 114, 30, label, { size: 13, color: now === id ? TF.theme.accent : undefined })) { s.choices[name] = id; s.page = 0; }
      });
      return now;
    },
    // Por qué está bloqueada una definición, o ''
    locked: (ctx, def) => ({ ERR_LEVEL: () => t('ui.needs_level', { n: def.level }), ERR_RESEARCH: () => t('ui.needs_research', { id: t(def.research || 'ui.tab.research') }) }[ctx.rt.app.blocked(def)] || (() => ''))(),
    // Tarjeta con nombre, explicación y botón. o: { info, side, label, disabled, color }. Devuelve true si se pulsa.
    card({ ui }, id, x, y, o) {
      ui.box(x, y, V.WIDTH, 92, C.panelLight);
      ui.text(o.title || t(id), x + 8, y + 6, { size: 14, width: 216 });
      ui.text(o.side || '', x + 8, y + 7, { size: 12, width: 216, align: 'right', color: C.accent });
      ui.text(o.info || '', x + 8, y + 25, { size: 11, width: 216, color: C.dim });
      return ui.button('card' + id, x + 6, y + 60, 220, 28, o.label, { size: 12, disabled: o.disabled, color: o.color || C.good, tip: o.tip });
    },
  });
})();
