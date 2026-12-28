// Local: mejoras permanentes, ampliaciones de terreno y aspecto del negocio.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  TF.panel('local', {
    icon: 'icon.local', needs: ['Upgrades', 'Expansion'],
    draw(ctx, x, y) {
      const { ui, rt, s } = ctx, app = rt.app;
      const card = (id, top, info, code, price, level, buy) => {
        ui.box(x, top, V.WIDTH, 92, C.panelLight);
        ui.text(t(id), x + 8, top + 6, { size: 15 });
        ui.text(level, x + 130, top + 8, { size: 12, width: 94, align: 'right', color: C.accent });
        ui.text(info, x + 8, top + 26, { size: 11, width: 216, color: C.dim });
        const label = code === 'ERR_LEVEL' || code === 'ERR_RESEARCH' || code === 'ERR_NEEDS_AREA' ? t('error.' + code) : code === 'ERR_MAX_LEVEL' ? t('ui.max') : V.money(price);
        if (ui.button('get' + id, x + 6, top + 58, 220, 30, label, { size: 12, disabled: code !== 'OK', color: C.good })) V.act(ctx, buy, { id });
      };
      const view = V.choice(ctx, x, y, 'local', [['upgrades', t('ui.upgrades_tab')], ['areas', t('ui.areas_tab')]].concat(app.isActive('Company') ? [['styles', t('ui.styles_tab')]] : []));
      const list0 = y + (app.isActive('Company') ? 74 : 40);
      // Al abrir las ampliaciones, la cámara se aleja para que se vean todas.
      if (view !== s.localView) {
        s.localView = view;
        if (view === 'areas') { const [x0, y0, x1, y1] = TF.venue.bounds(ctx); s.cam.x = (x0 + x1) * 16; s.cam.y = (y0 + y1) * 16 - 16; s.cam.zoom = 1; }
      }
      if (view === 'styles') {
        const info = app.query('Company.Info'), cfg = app.profile.modules.Company.config, defs = rt.content.styles;
        const next = (all, now) => all[(all.indexOf(now) + 1) % all.length];
        if (ui.button('logo', x, list0, 114, 40, t('ui.logo'), { icon: info.logo, size: 13 })) V.act(ctx, 'Company.SetIdentity', { logo: next(cfg.logos, info.logo) });
        if (ui.button('color', x + 118, list0, 114, 40, t('ui.color'), { size: 13, color: C.accent })) { V.act(ctx, 'Company.SetIdentity', { color: next(cfg.colors, info.color) }); C.accent = info.color; }
        V.pages(ctx, x, list0 + 48, Object.keys(defs), 4, 98, (id, top) => {
          const d = defs[id], owned = info.owned.indexOf(id) >= 0, used = info.styles[d.kind] === id, code = app.query('Company.CanStyle', id);
          const label = used ? t('ui.in_use') : owned ? t('ui.use') : V.locked(ctx, d) || V.money(d.price);
          if (V.card(ctx, id, x, top, { info: V.effects(d.effects || {}).split('\n').join(', '), label, disabled: used || code !== 'OK' })) V.act(ctx, 'Company.SetStyle', { id });
          ui.sprite('s' + id, d.asset + (d.kind === 'floor' ? '_a' : ''), x + 196, top + 6, { color: d.color, scale: 0.9 });
        });
        return;
      }
      if (view === 'upgrades') {
        const defs = rt.content.upgrades;
        V.pages(ctx, x, list0, Object.keys(defs), 5, 98, (id, top) => card(id, top, V.effects(defs[id].effects), app.query('Upgrades.CanBuy', id), app.query('Upgrades.Cost', id), app.query('Upgrades.Level', id) + '/' + defs[id].max, 'Upgrades.Buy'));
        return;
      }
      const defs = rt.content.areas, list = app.query('Expansion.ForSale');
      if (!list.length) ui.text(t('ui.all_areas'), x, list0 + 4, { width: V.WIDTH, color: C.dim });
      V.pages(ctx, x, list0, list, 5, 98, (id, top) => card(id, top, t('ui.cells', { n: defs[id].rect[2] * defs[id].rect[3] }), app.query('Expansion.CanBuy', id), defs[id].price, V.locked(ctx, defs[id]), 'Expansion.Buy'));
    },
  });
})();
