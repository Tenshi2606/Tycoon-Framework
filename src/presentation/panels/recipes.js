// Carta: qué se ofrece y a qué precio. Al pulsar una receta se ve su ficha: ingredientes, estación, tiempo, coste y a quién le gusta.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  const stationName = (content, type) => t(Object.keys(content.placeables).find((id) => content.placeables[id].station === type) || type);
  const unit = (app, content, id) => (app.isActive('Suppliers') ? app.query('Suppliers.Cost', id) : content.items[id].price * content.items[id].pack) / content.items[id].pack;
  const cost = (app, content, recipe) => { const need = content.recipes[recipe].ingredients; return Object.keys(need).reduce((n, id) => n + need[id] * unit(app, content, id), 0); };
  // Por qué no está en la carta, o ''
  const why = (ctx, id, ready) => V.locked(ctx, ctx.rt.content.recipes[id]) || (ready ? '' : t('ui.needs_station', { station: stationName(ctx.rt.content, ctx.rt.content.recipes[id].station) }));

  const sheet = function (ctx, x, y, id, ready) {
    const { ui, rt, s } = ctx, app = rt.app, d = rt.content.recipes[id], need = Object.keys(d.ingredients), spent = cost(app, rt.content, id), price = app.query('Menu.Price', id), blocked = why(ctx, id, ready);
    if (ui.button('sheet', x, y, V.WIDTH, 30, '< ' + t('ui.tab.menu'), { size: 13, sound: 'ui.back' })) { s.recipe = ''; return; }
    ui.box(x, y + 36, V.WIDTH, 44, C.panelLight);
    ui.sprite('sheet' + id, id, x + 6, y + 42, { scale: 2 });
    ui.text(t(id), x + 48, y + 41, { size: 16, color: C.accent });
    ui.text(blocked || t('ui.servings', { n: app.query('Production.Servings', id) }), x + 48, y + 61, { size: 11, width: 180, color: blocked ? C.bad : C.dim });
    ui.text(t('ui.ingredients'), x, y + 88, { size: 13, color: C.accent });
    const row = ui.compact ? 26 : 32;
    need.forEach((item, i) => {
      const top = y + 106 + i * row, have = app.query('Inventory.Count', item), ok = have >= d.ingredients[item];
      ui.sprite('ing' + item, item, x, top, { scale: row > 28 ? 1.75 : 1.5 });
      ui.text(t(item) + ' x' + d.ingredients[item], x + 34, top + 7, { size: 13 });
      ui.text(t('ui.you_have', { n: have }), x, top + 7, { size: 12, width: V.WIDTH, align: 'right', color: ok ? C.good : C.bad });
    });
    const facts = y + 112 + need.length * row, fans = Object.keys(rt.content.customers || {}).filter((c) => (rt.content.customers[c].likes || {})[id]);
    [[t('ui.station'), stationName(rt.content, d.station)], [t('ui.time'), t('ui.seconds', { n: d.seconds })], [t('ui.cost'), V.money(spent)], [t('ui.profit'), V.money(price - spent)]].forEach(([k, v, color], i) => {
      ui.text(k, x, facts + i * 18, { size: 12, color: C.dim });
      ui.text(v, x, facts + i * 18, { size: 12, width: V.WIDTH, align: 'right', color });
    });
    if (fans.length) ui.text(t('ui.fans', { list: fans.map((c) => t(c)).join(', ') }), x, facts + 76, { size: 11, width: V.WIDTH, color: C.dim });
    if (!app.isActive('Suppliers') || V.locked(ctx, d)) return;
    // Para diez raciones, sin contar lo que ya hay ni lo que está de camino
    const want = {};
    need.forEach((item) => { want[item] = d.ingredients[item] * 10; });
    const list = V.shopping(app, rt.content, want), total = list.reduce((n, item) => n + app.query('Suppliers.Cost', item), 0);
    if (ui.button('shop', x, ui.height - 46, V.WIDTH, 38, list.length ? t('ui.buy_for', { n: total }) : t('ui.enough'), { size: 13, disabled: !list.length, color: C.good, tip: t('ui.tip.buy_for') })) V.buy(ctx, list);
  };

  TF.panel('menu', {
    icon: 'icon.tab_menu', needs: ['Menu', 'Production'],
    draw(ctx, x, y) {
      const { ui, rt, s } = ctx, app = rt.app, defs = rt.content.recipes, now = app.query('Production.Menu');
      if (s.recipe) { sheet(ctx, x, y, s.recipe, now.indexOf(s.recipe) >= 0); return; }
      // Primero lo que se puede servir; después, lo que falta por conseguir.
      const list = now.concat(Object.keys(defs).filter((id) => now.indexOf(id) < 0));
      V.pages(ctx, x, y, list, 6, 94, (id, top) => {
        const ready = now.indexOf(id) >= 0, need = defs[id].ingredients;
        ui.box(x, top, V.WIDTH, 88, C.panelLight);
        if (ui.inside(x, top, V.WIDTH, 48)) ui.box(x + 2, top + 2, V.WIDTH - 4, 46, C.hover, 90);
        const price = ready ? app.query('Menu.Price', id) : defs[id].price, on = ready && app.query('Menu.Enabled', id), value = ready ? app.query('Menu.Value', id) : 1;
        ui.sprite('m' + id, id, x + 6, top + 6, { scale: 2, opacity: on ? 255 : 110 });
        ui.text(t(id), x + 46, top + 5, { size: 14, width: ready ? 134 : 184 });
        Object.keys(need).forEach((item, i) => {
          ui.sprite('mi' + id + item, item, x + 46 + i * 34, top + 26, { scale: 1.25 });
          ui.text(need[item], x + 66 + i * 34, top + 31, { size: 12, color: app.query('Inventory.Count', item) >= need[item] ? C.good : C.bad });
        });
        if (ready) {
          if (ui.button('on' + id, x + 182, top + 6, 44, 28, t(on ? 'ui.on' : 'ui.off'), { size: 14, color: on ? C.good : C.bad })) V.act(ctx, 'Menu.SetEnabled', { recipe: id, enabled: !on });
          if (ui.button('p-' + id, x + 6, top + 54, 44, 28, '-', { disabled: price <= 1 })) V.act(ctx, 'Menu.SetPrice', { recipe: id, price: price - 1 });
          ui.text(V.money(price), x + 54, top + 53, { width: 124, align: 'center', color: value < 0.8 ? C.bad : value > 1 ? C.good : C.text });
          ui.text(t('ui.advised', { n: defs[id].price }), x + 54, top + 71, { size: 10, width: 124, align: 'center', color: C.dim });
          if (ui.button('p+' + id, x + 182, top + 54, 44, 28, '+')) V.act(ctx, 'Menu.SetPrice', { recipe: id, price: price + 1 });
        } else ui.text(why(ctx, id, ready), x + 8, top + 60, { size: 12, width: 216, color: C.accent });
        if (ui.inside(x, top, 180, 48)) ui.tip(t('ui.needs', { list: V.amounts(need) }) + '\n' + t('ui.tip.recipe'));
        if (ui.hit(x, top, V.WIDTH, 50)) { s.recipe = id; TF.audio.play(ctx.scene, 'ui.click'); }
      });
    },
  });
})();
