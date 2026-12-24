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
    lines(ui, x, y, w, [
      ['income', V.money(V.sum(d.income)), C.good], ['expenses', V.money(V.sum(d.expenses)), C.bad],
      ['served', V.sum(d.served)], ['happy', d.happy], ['lost', d.lost], ['satisfaction', average + '%'],
    ].map(([k, v, c]) => [t('ui.stat.' + k), v, c]));
  };
  TF.panel('stats', {
    icon: 'icon.stats', needs: ['Statistics'],
    draw(ctx, x, y) {
      const { ui, rt } = ctx, today = rt.app.query('Statistics.Today');
      ui.text(t('ui.today'), x, y, { color: C.accent });
      V.day(ctx, today, x, y + 26, V.WIDTH);
      ui.text(t('ui.expense_list'), x, y + 184, { color: C.accent });
      const spent = Object.keys(today.expenses).sort((a, b) => today.expenses[b] - today.expenses[a]);
      lines(ui, x, y + 210, V.WIDTH, spent.map((k) => [t('reason.' + k), V.money(today.expenses[k])]));
      const top = y + 220 + spent.length * 24;
      ui.text(t('ui.last_days'), x, top, { color: C.accent });
      rt.app.query('Statistics.History').slice(-5).reverse().forEach((d, i) => ui.text(t('ui.day_line', { day: d.day, n: Math.round(V.sum(d.income) - V.sum(d.expenses)) }), x, top + 26 + i * 22, { size: 14 }));
    },
  });
})();
