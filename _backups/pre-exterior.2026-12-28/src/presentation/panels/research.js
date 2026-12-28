// Investigación: gastar puntos para desbloquear contenido.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  // Nombres de todo lo que desbloquea
  const unlocks = (content, id) => Object.values(content).flatMap((defs) => Object.keys(defs).filter((k) => defs[k].research === id)).map((k) => t(k)).join(', ');
  TF.panel('research', {
    icon: 'icon.research', needs: ['Research'],
    draw(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, defs = rt.content.research;
      ui.text(t('ui.points', { n: app.query('Research.Points') }), x, y, { color: C.accent });
      ui.text(t('ui.tip.research'), x, y + 22, { size: 11, width: V.WIDTH, color: C.dim });
      V.pages(ctx, x, y + 62, Object.keys(defs), 5, 98, (id, top) => {
        const code = app.query('Research.CanUnlock', id), done = app.query('Research.Done', id);
        const label = done ? t('ui.done') : code === 'ERR_RESEARCH' ? t('ui.needs_research', { id: t(defs[id].needs) }) : V.locked(ctx, defs[id]) || t('ui.points', { n: defs[id].cost });
        if (V.card(ctx, id, x, top, { info: unlocks(rt.content, id), label, disabled: code !== 'OK', tip: t(id + '.text') })) V.act(ctx, 'Research.Unlock', { id });
      });
    },
  });
})();
