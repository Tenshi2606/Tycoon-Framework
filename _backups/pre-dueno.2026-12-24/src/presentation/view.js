// Piezas comunes de la pantalla de juego: medidas, avisos, formatos y listas.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t;
  const V = Object.assign(TF.view, {
    TOP: 48, SIDE: 256, BOTTOM: 80, WIDTH: 232, // WIDTH: ancho útil de un panel
    money: (n) => t('ui.money', { n: Math.round(n) }),
    sum: (map) => Object.values(map).reduce((a, b) => a + b, 0),
    toast(ctx, text, bad) { ctx.s.toasts.push({ text, bad, left: 3 }); if (ctx.s.toasts.length > 4) ctx.s.toasts.shift(); },
    // Ejecuta un command y avisa si no se pudo.
    act(ctx, name, args) {
      const r = ctx.rt.app.call(name, args);
      if (!r.ok) { V.toast(ctx, t('error.' + r.code), true); TF.audio.play(ctx.scene, 'ui.denied'); }
      return r;
    },
    // Siguiente paso de un pedido hecho a mano por el jugador.
    nextStep(ctx, order) {
      if (order.status === 'pending') V.act(ctx, 'Orders.Prepare', { id: order.id });
      else if (order.status === 'ready') V.act(ctx, 'Orders.Serve', { id: order.id });
    },
    // { "customers.rate": 0.15 } -> "+15 % clientes"
    effects: (map) => Object.keys(map).map((id) => (map[id] < 0 ? '' : '+') + (TF.stats[id] === 'percent' ? Math.round(map[id] * 100) + '%' : map[id]) + ' ' + t('stat.' + id)).join('\n'),
    // Lista por páginas. row(id, y) dibuja una fila.
    pages({ ui, s }, x, y, ids, perPage, height, row) {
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
    locked: (ctx, def) => (ctx.rt.app.allowed(def) ? '' : t('ui.needs_level', { n: def.level })),
  });
})();
