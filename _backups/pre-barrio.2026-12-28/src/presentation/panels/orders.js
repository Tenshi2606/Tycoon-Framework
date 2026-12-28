// Pedidos en curso, para hacerlos a mano o ver cómo los lleva el personal.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  TF.panel('orders', {
    icon: 'icon.orders', needs: ['Orders', 'Customers'],
    draw(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, list = app.query('Orders.List');
      if (!list.length) {
        const phase = app.query('Business.Phase');
        ui.text(t('ui.no_orders') + '\n\n' + t('ui.tip.' + (phase === 'settling' ? 'closing' : phase)) + '\n\n' + t(ui.touch ? 'ui.tip.camera_touch' : 'ui.tip.camera'), x, y, { width: V.WIDTH, size: 14, color: C.dim });
      }
      const rows = Math.max(1, Math.min(6, Math.floor((ui.height - 30 - y) / 86)));
      list.slice(0, rows).forEach((o, i) => {
        const c = app.query('Customers.List').find((q) => q.id === o.client), top = y + i * 86;
        ui.box(x, top, V.WIDTH, 80, C.panelLight);
        ui.sprite('r' + o.id, o.recipe, x + 6, top + 4, { scale: 2 });
        ui.text(t(o.recipe), x + 46, top + 5, { width: 182 });
        const need = rt.content.recipes[o.recipe].ingredients;
        ui.text(V.amounts(need), x + 46, top + 23, { size: 10, width: 182, color: o.status !== 'pending' || app.query('Production.InStock', o.recipe) ? C.dim : C.bad });
        if (c) ui.bar(x + 6, top + 36, 220, 6, c.left / c.total, c.left / c.total < 0.35 ? C.bad : C.good);
        const code = o.status === 'pending' ? app.query('Production.CanStart', o.recipe) : 'OK';
        const label = o.status === 'pending' ? (code === 'OK' ? 'ui.prepare' : 'status.' + code) : o.status === 'ready' ? 'ui.serve' : o.status === 'carried' ? 'ui.carried' : 'ui.preparing';
        const given = V.assigned(app, o.id) && (o.status === 'pending' || o.status === 'ready');
        if (ui.button('step' + o.id, x + 6, top + 46, 220, 30, t(given ? 'ui.assigned' : label), { tip: code === 'ERR_NO_STOCK' ? t('ui.missing', { list: V.missing(ctx, o.recipe) }) : '', disabled: given || code !== 'OK' || o.status === 'preparing' || o.status === 'carried', color: o.status === 'ready' ? C.good : undefined })) V.nextStep(ctx, o);
      });
      if (list.length > rows) ui.text(t('ui.more_orders', { n: list.length - rows }), x, y + rows * 86, { color: C.dim });
    },
  });
})();
