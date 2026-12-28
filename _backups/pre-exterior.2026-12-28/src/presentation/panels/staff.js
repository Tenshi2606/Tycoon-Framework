// Personal: equipo con su zona, ánimo y rasgos, y a quién contratar: candidatos (Hiring) o, sin ese módulo, puestos.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  // Lo que hacen unos rasgos, para la ayuda
  const explain = (defs, ids) => ids.map((id) => {
    const d = defs[id], own = ['speed', 'effort', 'learn', 'wage'].filter((k) => d[k]).map((k) => (d[k] > 0 ? '+' : '') + Math.round(d[k] * 100) + '% ' + t('ui.trait.' + k));
    if (d.mood) own.push((d.mood > 0 ? '+' : '') + d.mood + ' ' + t('ui.trait.mood'));
    return t(id) + ': ' + own.concat(d.effects ? V.effects(d.effects).split('\n') : []).join(', ');
  }).join('\n');
  const names = (ids) => ids.map((id) => t(id)).join(', ');
  const candidates = function (ctx, x, y) {
    const { ui, rt } = ctx, app = rt.app, defs = rt.content.employees, list = app.query('Hiring.List'), cash = app.query('Economy.Cash'), full = app.query('Employees.Staff') >= app.query('Employees.Slots'), cost = app.query('Hiring.SearchCost');
    if (ui.button('search', x, y, V.WIDTH, 32, t('ui.search', { n: cost }), { size: 13, disabled: cost > cash })) { V.act(ctx, 'Hiring.Search'); return; }
    if (!list.length) ui.text(t('ui.no_candidates'), x, y + 44, { size: 14, width: V.WIDTH, color: C.dim });
    V.pages(ctx, x, y + 38, list.map((c) => c.id), 5, 98, (id, top) => {
      const c = list.find((o) => o.id === id);
      ui.box(x, top, V.WIDTH, 92, C.panelLight);
      ui.sprite('h' + id, c.type + '.idle', x + 2, top + 4, { scale: 1.5 });
      ui.text(c.name || t(c.type), x + 54, top + 4, { size: 15 });
      ui.text(t(c.type), x + 54, top + 5, { size: 11, width: 172, align: 'right', color: C.accent });
      ui.text(defs[c.type].tasks.map((k) => t('task.' + k)).join(', '), x + 54, top + 23, { size: 10, width: 176, color: C.dim });
      ui.text(names(c.traits), x + 54, top + 45, { size: 11, width: 176 });
      if (ui.inside(x, top, V.WIDTH, 60) && c.traits.length) ui.tip(explain(rt.content.traits, c.traits));
      if (ui.button('hire' + id, x + 6, top + 61, 128, 27, t('ui.hire_for', { n: c.hire }), { size: 12, disabled: c.hire > cash || full, color: C.good })) V.act(ctx, 'Hiring.Hire', { id });
      ui.text(t('ui.wage', { n: c.wage }), x + 140, top + 68, { size: 11, color: C.accent });
    });
  };
  TF.panel('staff', {
    icon: 'icon.staff', needs: ['Employees'],
    draw(ctx, x, y) {
      const { ui, rt, s } = ctx, app = rt.app, defs = rt.content.employees, list = app.query('Employees.List'), cash = app.query('Economy.Cash'), max = app.query('Employees.Slots'), hired = app.query('Employees.Staff');
      const view = V.choice(ctx, x, y, 'staff', [['team', t('ui.team') + ' ' + hired + '/' + max], ['hire', t('ui.hire_tab')]]);
      if (ui.compact) y -= 34; // en pantalla pequeña no hay sitio para el resumen: el equipo ya sale en la pestaña
      else ui.text(t('ui.team_size', { n: hired, max, wages: app.query('Employees.Wages') }), x, y + 38, { size: 12, width: V.WIDTH, color: C.dim });
      if (view === 'hire' && app.isActive('Hiring')) { candidates(ctx, x, y + 72); return; }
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
      V.pages(ctx, x, y + 72, list.map((e) => e.id), 4, ui.compact ? 130 : 134, (id, top) => {
        const i = list.findIndex((e) => e.id === id), e = list[i], on = s.tool && s.tool.kind === 'zone' && s.tool.id === id;
        ui.box(x, top, V.WIDTH, 128, C.panelLight);
        ui.box(x, top, 6, 128, TF.venue.zoneColor(i));
        ui.sprite('e' + id, app.query('Agents.Get', id).look + '.idle', x + 8, top + 4, { scale: 1 });
        ui.text(e.name || t(e.type), x + 46, top + 5, { size: 15 });
        ui.text(t('ui.level', { n: app.query('Employees.Skill', id) }), x + 46, top + 6, { size: 12, width: 180, align: 'right', color: C.accent });
        ui.bar(x + 150, top + 28, 76, 8, e.energy / 100, e.energy < 25 ? C.bad : C.good);
        const mine = defs[e.type].owner;
        if (!mine) {
          ui.bar(x + 150, top + 40, 76, 6, e.mood / 100, e.mood < 25 ? C.bad : C.accent);
          if (ui.inside(x + 150, top + 38, 76, 12)) ui.tip(t('ui.mood', { n: Math.round(e.mood) }) + '\n' + t('ui.tip.mood'));
        }
        ui.text(names(e.traits) || t(e.type), x + 12, top + 46, { size: 11, width: 134, color: C.dim });
        if (e.traits.length && ui.inside(x, top, 146, 62)) ui.tip(explain(rt.content.traits, e.traits));
        if (ui.inside(x + 150, top + 22, 76, 16)) ui.tip(t('ui.energy', { n: Math.round(e.energy) }) + '\n' + t('ui.tip.energy'));
        ui.text(e.job ? t('task.' + e.job.task) : t('ui.idle'), x + 46, top + 24, { size: 12, color: e.job ? C.good : C.dim });
        if (ui.button('z' + id, x + 12, top + 64, 116, 28, t(e.zone ? 'ui.zone_set' : 'ui.zone_all'), { size: 12, color: on ? C.accent : undefined })) s.tool = on ? null : { kind: 'zone', id };
        if (ui.button('auto' + id, x + 134, top + 64, 92, 28, t(e.auto ? 'ui.works_auto' : 'ui.works_manual'), { size: 12, color: e.auto ? C.good : undefined, tip: t('ui.tip.auto') })) V.act(ctx, 'Employees.SetAuto', { id, auto: !e.auto });
        const cost = app.query('Employees.TrainCost', id), raise = app.query('Employees.RaiseCost', id);
        if (ui.button('train' + id, x + 12, top + 96, mine ? 214 : 74, 28, cost ? t('ui.train', { n: cost }) : t('ui.max'), { size: mine ? 12 : 10, disabled: !cost || cost > cash, tip: t('ui.tip.train') })) V.act(ctx, 'Employees.Train', { id });
        if (!mine && ui.button('raise' + id, x + 88, top + 96, 66, 28, t('ui.raise', { n: raise }), { size: 10, disabled: e.mood > 90, tip: t('ui.tip.raise') + '\n' + t('ui.wage', { n: e.wage }) })) V.act(ctx, 'Employees.Raise', { id });
        if (!mine && ui.button('fire' + id, x + 156, top + 96, 70, 28, t('ui.fire'), { size: 10, color: C.bad })) { V.act(ctx, 'Employees.Fire', { id }); s.tool = null; }
      }, ui.compact ? 0 : 74);
      if (list.length && !ui.compact) ui.text(t('ui.tip.zone'), x, ui.height - 72, { size: 11, width: V.WIDTH, color: C.dim });
    },
  });
})();
