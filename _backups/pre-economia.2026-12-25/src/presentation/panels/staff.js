// Personal: equipo contratado con su zona de trabajo, y puestos que se pueden contratar.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  TF.panel('staff', {
    icon: 'icon.staff', needs: ['Employees'],
    draw(ctx, x, y) {
      const { ui, rt, s } = ctx, app = rt.app, defs = rt.content.employees, list = app.query('Employees.List'), cash = app.query('Economy.Cash'), max = app.query('Employees.Slots'), hired = app.query('Employees.Staff');
      const view = V.choice(ctx, x, y, 'staff', [['team', t('ui.team')], ['hire', t('ui.hire_tab')]]);
      ui.text(t('ui.team_size', { n: hired, max, wages: app.query('Employees.Wages') }), x, y + 38, { size: 12, width: V.WIDTH, color: C.dim });
      if (view === 'hire') {
        V.pages(ctx, x, y + 72, Object.keys(defs).filter((id) => !defs[id].owner), 5, 92, (id, top) => {
          const d = defs[id], locked = V.locked(ctx, d);
          ui.box(x, top, V.WIDTH, 86, C.panelLight);
          ui.sprite('h' + id, id + '.idle', x + 2, top + 10, { scale: 1.5, opacity: locked ? 110 : 255 });
          ui.text(t(id), x + 54, top + 5, { size: 15 });
          ui.text(d.tasks.map((k) => t('task.' + k)).join(', '), x + 54, top + 23, { size: 11, width: 174, color: C.dim });
          if (ui.button('hire' + id, x + 54, top + 54, 80, 28, locked || V.money(d.hire), { size: locked ? 11 : 14, disabled: !!locked || d.hire > cash || hired >= max, color: C.good })) V.act(ctx, 'Employees.Hire', { type: id });
          ui.text(t('ui.wage', { n: d.wage }), x + 138, top + 61, { size: 11, color: C.accent });
        });
        return;
      }
      if (!list.length) ui.text(t('ui.no_team'), x, y + 76, { size: 14, width: V.WIDTH, color: C.dim });
      V.pages(ctx, x, y + 72, list.map((e) => e.id), 4, 116, (id, top) => {
        const i = list.findIndex((e) => e.id === id), e = list[i], on = s.tool && s.tool.kind === 'zone' && s.tool.id === id;
        ui.box(x, top, V.WIDTH, 110, C.panelLight);
        ui.box(x, top, 6, 110, TF.venue.zoneColor(i));
        ui.sprite('e' + id, app.query('Agents.Get', id).look + '.idle', x + 8, top + 4, { scale: 1 });
        ui.text(e.name || t(e.type), x + 46, top + 5, { size: 15 });
        ui.text(t('ui.level', { n: app.query('Employees.Skill', id) }), x + 46, top + 6, { size: 12, width: 180, align: 'right', color: C.accent });
        ui.bar(x + 150, top + 28, 76, 8, e.energy / 100, e.energy < 25 ? C.bad : C.good);
        if (ui.inside(x + 150, top + 22, 76, 20)) ui.tip(t('ui.energy', { n: Math.round(e.energy) }) + '\n' + t('ui.tip.energy'));
        ui.text(e.job ? t('task.' + e.job.task) : t('ui.idle'), x + 46, top + 24, { size: 12, color: e.job ? C.good : C.dim });
        if (ui.button('z' + id, x + 12, top + 46, 116, 28, t(e.zone ? 'ui.zone_set' : 'ui.zone_all'), { size: 12, color: on ? C.accent : undefined })) s.tool = on ? null : { kind: 'zone', id };
        if (ui.button('auto' + id, x + 134, top + 46, 92, 28, t(e.auto ? 'ui.works_auto' : 'ui.works_manual'), { size: 12, color: e.auto ? C.good : undefined, tip: t('ui.tip.auto') })) V.act(ctx, 'Employees.SetAuto', { id, auto: !e.auto });
        const cost = app.query('Employees.TrainCost', id);
        if (ui.button('train' + id, x + 12, top + 78, defs[e.type].owner ? 214 : 116, 28, cost ? t('ui.train', { n: cost }) : t('ui.max'), { size: 12, disabled: !cost || cost > cash, tip: t('ui.tip.train') })) V.act(ctx, 'Employees.Train', { id });
        if (!defs[e.type].owner && ui.button('fire' + id, x + 134, top + 78, 92, 28, t('ui.fire'), { size: 12, color: C.bad })) { V.act(ctx, 'Employees.Fire', { id }); s.tool = null; }
      });
      if (list.length) ui.text(t('ui.tip.zone'), x, ui.height - 72, { size: 11, width: V.WIDTH, color: C.dim });
    },
  });
})();
