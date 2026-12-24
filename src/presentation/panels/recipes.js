// Carta: qué se ofrece y a qué precio.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  TF.panel('menu', {
    icon: 'icon.tab_menu', needs: ['Menu', 'Production'],
    draw(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, defs = rt.content.recipes, list = app.query('Production.Menu');
      if (!list.length) { ui.text(t('ui.no_menu'), x, y, { width: V.WIDTH, color: C.dim }); return; }
      V.pages(ctx, x, y, list, 6, 82, (id, top) => {
        const price = app.query('Menu.Price', id), on = app.query('Menu.Enabled', id), value = app.query('Menu.Value', id);
        ui.box(x, top, V.WIDTH, 76, C.panelLight);
        ui.sprite('m' + id, id, x + 6, top + 4, { scale: 2, opacity: on ? 255 : 110 });
        ui.text(t(id), x + 46, top + 5, { size: 15, width: 130 });
        ui.text(t('ui.advised', { n: defs[id].price }), x + 46, top + 24, { size: 11, color: C.dim });
        if (ui.button('on' + id, x + 182, top + 6, 44, 28, t(on ? 'ui.on' : 'ui.off'), { size: 14, color: on ? C.good : C.bad })) V.act(ctx, 'Menu.SetEnabled', { recipe: id, enabled: !on });
        if (ui.button('p-' + id, x + 6, top + 42, 44, 28, '-', { disabled: price <= 1 })) V.act(ctx, 'Menu.SetPrice', { recipe: id, price: price - 1 });
        ui.text(V.money(price), x + 54, top + 47, { width: 124, align: 'center', color: value < 0.8 ? C.bad : value > 1 ? C.good : C.text });
        if (ui.button('p+' + id, x + 182, top + 42, 44, 28, '+')) V.act(ctx, 'Menu.SetPrice', { recipe: id, price: price + 1 });
      });
    },
  });
})();
