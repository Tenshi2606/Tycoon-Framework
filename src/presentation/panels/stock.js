// Almacén: existencias, compras, cajas por guardar y mínimo de reposición automática.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  TF.panel('stock', {
    icon: 'icon.stock', needs: ['Inventory', 'Suppliers'],
    draw(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, defs = rt.content.items;
      const used = app.query('Inventory.Used'), max = app.query('Inventory.Capacity'), boxes = app.query('Suppliers.Boxes').filter((b) => !b.left && !b.carried).length;
      ui.text(t('ui.capacity', { used, max }), x, y, { size: 14, color: C.dim });
      ui.bar(x, y + 18, V.WIDTH, 8, used / max, used / max > 0.9 ? C.bad : C.good);
      if (ui.button('store', x, y + 32, 114, 32, t('ui.store_boxes', { n: boxes }), { size: 11, disabled: !boxes, color: C.good })) TF.venue.storeBoxes(ctx);
      // De una vez, todo lo que usa la carta
      const menu = app.query(app.isActive('Menu') ? 'Menu.List' : 'Production.Menu'), uses = {}, want = {};
      Object.keys(rt.content.recipes).forEach((id) => Object.keys(rt.content.recipes[id].ingredients).forEach((i) => { (uses[i] = uses[i] || []).push(t(id)); if (menu.indexOf(id) >= 0) want[i] = 10; }));
      const list = V.shopping(app, rt.content, want), total = list.reduce((n, i) => n + app.query('Suppliers.Cost', i), 0);
      if (ui.button('fill', x + 118, y + 32, 114, 32, list.length ? t('ui.fill', { n: total }) : t('ui.filled'), { size: 11, disabled: !list.length, color: C.accent, tip: t('ui.tip.fill') })) V.buy(ctx, list);
      V.pages(ctx, x, y + 72, Object.keys(defs), 6, 74, (id, top) => {
        const d = defs[id], locked = V.locked(ctx, d), rule = app.query('Suppliers.Rule', id), coming = app.query('Suppliers.Incoming', id);
        ui.box(x, top, V.WIDTH, 70, C.panelLight);
        ui.sprite('i' + id, id, x + 4, top + 2, { scale: 2, opacity: locked ? 110 : 255 });
        ui.text(t(id), x + 42, top + 4, { size: 14, width: 120 });
        ui.text('x' + app.query('Inventory.Count', id), x + 160, top + 4, { width: 66, align: 'right', color: C.accent });
        ui.text(coming ? t('ui.incoming', { n: coming }) : '', x + 42, top + 21, { size: 11, color: C.good });
        const factor = app.isActive('Market') ? Math.round(app.query('Market.Factor', id) * 100) : 100;
        if (factor !== 100) ui.text(factor + '%', x + 160, top + 22, { size: 11, width: 66, align: 'right', color: factor > 115 ? C.bad : factor < 90 ? C.good : C.dim });
        if (ui.inside(x, top, V.WIDTH, 36)) ui.tip(t('ui.used_in', { list: (uses[id] || []).join(', ') || '-' }) + (d.spoils ? '\n' + t('ui.spoils', { n: Math.round(d.spoils * 100) }) : ''));
        if (locked) { ui.text(locked, x + 6, top + 46, { size: 13, color: C.dim }); return; }
        if (ui.button('buy' + id, x + 4, top + 38, 104, 28, t('ui.buy_short', { qty: d.pack, n: app.query('Suppliers.Cost', id) }), { size: 13, disabled: app.query('Suppliers.CanBuy', id) !== 'OK' })) V.act(ctx, 'Suppliers.Buy', { item: id });
        if (ui.button('m-' + id, x + 114, top + 38, 24, 28, '-', { disabled: !rule })) V.act(ctx, 'Suppliers.SetRule', { item: id, min: rule - 5 });
        ui.text(rule ? t('ui.auto') + '\n' + rule : t('ui.auto_off'), x + 138, top + (rule ? 40 : 46), { size: 11, width: 64, align: 'center', color: rule ? C.accent : C.dim });
        if (ui.button('m+' + id, x + 204, top + 38, 24, 28, '+', { disabled: rule >= max })) V.act(ctx, 'Suppliers.SetRule', { item: id, min: rule + 5 });
      });
    },
  });
})();
