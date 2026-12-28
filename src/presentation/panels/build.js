// Construir: catálogo por categorías; al elegir un mueble del local, moverlo, girarlo o venderlo.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  const about = (d) => [d.seats && t('ui.attr.seats', { n: d.seats.length }), d.storage && t('ui.attr.storage', { n: d.storage }), d.ambience && t('ui.attr.ambience', { n: d.ambience }), d.rest && t('ui.attr.rest'), d.light && t('ui.attr.light'), d.power && t('ui.attr.power', { n: d.power }), d.walkable && t('ui.attr.walkable')].filter(Boolean).join(', ');
  TF.panel('build', {
    icon: 'icon.build', needs: ['Building'],
    draw(ctx, x, y) {
      const { ui, rt, s } = ctx, app = rt.app, defs = rt.content.placeables, cash = app.query('Economy.Cash');
      // Con el local abierto solo se puede colocar.
      const locked = app.query('Building.Locked');
      if (locked) { s.selected = 0; if (s.tool && s.tool.kind !== 'place') s.tool = null; }
      const picked = s.selected && app.query('Building.Get', s.selected);
      if (picked) {
        const d = defs[picked.def];
        ui.text(t(picked.def), x, y, { width: V.WIDTH, color: C.accent });
        ui.text(about(d), x, y + 24, { size: 14, width: V.WIDTH, color: C.dim });
        const move = () => { s.tool = { kind: 'move', id: picked.id, def: picked.def, rot: picked.rot || 0 }; };
        if (ui.button('move', x, y + 60, V.WIDTH, 40, t('ui.move'), { color: s.tool ? C.accent : undefined })) move();
        if (ui.button('rotate', x, y + 106, V.WIDTH, 40, t('ui.rotate'), { disabled: !d.rotates }) || (d.rotates && !s.tool && ui.enabled && ui.key(82))) V.act(ctx, 'Building.Move', { id: picked.id, x: picked.x, y: picked.y, rot: picked.rot ? 0 : 1 });
        if (ui.button('sell', x, y + 152, V.WIDTH, 40, t('ui.sell', { n: app.query('Building.Value', picked.id) }), { color: C.bad }) || (ui.enabled && ui.key(46))) { V.act(ctx, 'Building.Remove', { id: picked.id }); s.selected = 0; s.tool = null; }
        if (ui.button('copy', x, y + 198, V.WIDTH, 40, t('ui.copy'))) { s.selected = 0; s.tool = { kind: 'place', def: picked.def, rot: picked.rot || 0 }; }
        if (ui.button('unselect', x, y + 244, V.WIDTH, 40, t('ui.back'), { sound: 'ui.back' })) { s.selected = 0; s.tool = null; }
        return;
      }
      const categories = Object.keys(defs).map((id) => defs[id].category).filter((c, i, all) => all.indexOf(c) === i);
      const category = V.choice(ctx, x, y, 'category', categories.map((c) => [c, t('category.' + c)])), top = y + Math.ceil(categories.length / 2) * 34 + 6;
      if (app.query('Building.CanUndo') && !ui.compact && ui.button('undo', x, ui.height - 130, V.WIDTH, 28, t('ui.undo'), { size: 13, tip: t('ui.tip.undo') })) V.act(ctx, 'Building.Undo');
      const selling = s.tool && s.tool.kind === 'sell';
      if (ui.button('demolish', x, ui.height - (ui.compact ? 38 : 98), V.WIDTH, 30, t('ui.demolish'), { size: 13, disabled: locked, color: selling ? C.accent : C.bad, tip: t('ui.tip.demolish') })) s.tool = selling ? null : { kind: 'sell' };
      V.pages(ctx, x, top, Object.keys(defs).filter((id) => defs[id].category === category), 5, 62, (id, ry) => {
        const d = defs[id], why = V.locked(ctx, d), on = s.tool && s.tool.def === id;
        if (ui.button('p' + id, x, ry, V.WIDTH, 56, '', { disabled: !!why || d.price > cash, color: on ? C.accent : C.panelLight })) s.tool = on ? null : { kind: 'place', def: id, rot: 0 };
        const scale = Math.min(1, 48 / (32 * Math.max(d.size[0], d.size[1])));
        ui.sprite('t' + id, id, x + 6 + (48 - 32 * d.size[0] * scale) / 2, ry + (56 - 32 * d.size[1] * scale) / 2, { scale, opacity: why ? 110 : 255 });
        ui.text(t(id), x + 60, ry + 5, { size: 14, width: 168 });
        ui.text(why || V.money(d.price), x + 60, ry + 22, { size: 14, color: why ? C.dim : d.price > cash ? C.bad : on ? C.dark : C.accent });
        ui.text(about(d), x + 60, ry + 39, { size: 10, width: 170, color: on ? C.dark : C.dim });
      }, ui.compact ? 36 : 130);
      if (!ui.compact) ui.text(t(s.tool ? (ui.touch ? 'ui.tip.place_touch' : 'ui.tip.place') : locked ? 'ui.build_locked' : 'ui.tip.build'), x, ui.height - 60, { size: 12, width: V.WIDTH, color: C.dim });
    },
  });
})();
