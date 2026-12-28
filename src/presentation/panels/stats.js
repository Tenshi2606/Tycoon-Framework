// Datos: resumen de hoy, en qué se gasta y últimos días. TF.view.day dibuja también el resumen de fin de jornada.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  const lines = (ui, x, y, w, rows) => rows.forEach(([label, value, color], i) => {
    ui.text(label, x, y + i * 24, { size: 14 });
    ui.text(value, x, y + i * 24, { size: 14, width: w, align: 'right', color: color || C.text });
  });
  V.day = function ({ ui }, d, x, y, w) {
    const people = d.happy + d.lost, average = d.day ? d.satisfaction : people ? Math.round(d.satisfaction / people) : 0;
    const best = Object.keys(d.served).sort((a, b) => d.served[b] - d.served[a])[0];
    lines(ui, x, y, w, [
      ['income', V.money(V.sum(d.income)), C.good], ['expenses', V.money(V.sum(d.expenses)), C.bad],
      ['served', V.sum(d.served)], ['best', best ? t(best) : '-'], ['happy', d.happy], ['lost', d.lost], ['satisfaction', average + '%'],
    ].map(([k, v, c]) => [t('ui.stat.' + k), v, c]));
  };
  TF.panel('stats', {
    icon: 'icon.stats', needs: ['Statistics'],
    draw(ctx, x, y) {
      const { ui, rt } = ctx, today = rt.app.query('Statistics.Today'), view = V.choice(ctx, x, y, 'stats', [['today', t('ui.today')], ['history', t('ui.last_days')]].concat(rt.app.isActive('Achievements') ? [['achievements', t('ui.achievements')]] : []));
      y += rt.app.isActive('Achievements') ? 74 : 40;
      if (view === 'achievements') {
        const app = rt.app, done = app.query('Achievements.Done'), active = app.query('Achievements.Active'), all = Object.keys(rt.content.achievements);
        V.pages(ctx, x, y, active.sort((a, b) => b.value / b.count - a.value / a.count).map((o) => o.id).concat(done), 9, 50, (id, top) => {
          const o = active.find((q) => q.id === id);
          ui.box(x, top, V.WIDTH, 46, C.panelLight);
          ui.sprite('ac' + id, 'icon.star', x + 6, top + 7, { scale: 2, opacity: o ? 60 : 255 });
          ui.text(t(id), x + 46, top + 6, { size: 12, width: 180, color: o ? undefined : C.accent });
          if (o) { ui.bar(x + 46, top + 30, 120, 8, o.value / o.count, C.good); ui.text(Math.min(o.count, Math.floor(o.value)) + '/' + o.count, x, top + 28, { size: 11, width: V.WIDTH - 6, align: 'right', color: C.dim }); }
          else ui.text(t('ui.achieved'), x + 46, top + 28, { size: 11, color: C.good });
        }, 18);
        ui.text(done.length + '/' + all.length, x, ui.height - 20, { size: 12, width: V.WIDTH, align: 'right', color: C.dim });
        return;
      }
      if (view === 'history') {
        const days = rt.app.query('Statistics.History').slice(-10), net = (d) => V.sum(d.income) - V.sum(d.expenses), most = Math.max(1, ...days.map((d) => Math.abs(net(d)))), step = Math.floor((ui.height - y - 20) / 10);
        days.reverse().forEach((d, i) => {
          const n = net(d), h = Math.min(34, step - 4), top = y + i * Math.min(38, step);
          ui.box(x, top, V.WIDTH, h, C.panelLight);
          ui.box(x, top, Math.max(2, (V.WIDTH * Math.abs(n)) / most), h, n < 0 ? C.bad : C.good, 110);
          ui.text(t('ui.day_line', { day: d.day, n: Math.round(n) }), x + 8, top + h / 2 - 7, { size: 13 });
          ui.text(d.satisfaction + '%', x, top + h / 2 - 7, { size: 13, width: V.WIDTH - 8, align: 'right', color: C.accent });
        });
        return;
      }
      V.day(ctx, today, x, y, V.WIDTH);
      ui.text(t('ui.expense_list'), x, y + 176, { color: C.accent });
      const spent = Object.keys(today.expenses).sort((a, b) => today.expenses[b] - today.expenses[a]);
      lines(ui, x, y + 200, V.WIDTH, spent.slice(0, Math.floor((ui.height - y - 204) / 24)).map((k) => [t('reason.' + k), V.money(today.expenses[k])]));
    },
  });
})();
