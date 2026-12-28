// Oficina: encargos, campañas, préstamos y noticias. Cada apartado aparece si su módulo está activo.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  const views = {
    Contracts(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, defs = rt.content.contracts, active = app.query('Contracts.Active');
      const reward = (d) => ['+' + V.money(d.cash), d.xp && '+' + d.xp + ' XP', d.reputation && '+' + d.reputation + ' ' + t('ui.reputation')].filter(Boolean).join(', ') + (d.penalty ? '\n' + t('ui.penalty', { n: d.penalty }) : '');
      active.forEach((c, i) => {
        const d = defs[c.id], top = y + i * 64;
        ui.box(x, top, V.WIDTH, 58, C.panelLight);
        ui.text(t(c.id), x + 8, top + 6, { size: 13, width: 216 });
        ui.bar(x + 8, top + 26, 216, 8, c.value / d.count, C.good);
        ui.text(Math.floor(c.value) + '/' + d.count, x + 8, top + 39, { size: 12 });
        ui.text(t('ui.days_left', { n: c.days }), x + 8, top + 39, { size: 12, width: 216, align: 'right', color: C.accent });
      });
      const top0 = y + active.length * 64;
      ui.text(t('ui.offers'), x, top0 + 4, { size: 13, color: C.accent });
      V.pages(ctx, x, top0 + 24, app.query('Contracts.Offers'), 3, 98, (id, top) => {
        if (V.card(ctx, id, x, top, { info: reward(defs[id]), side: t('ui.days', { n: defs[id].days }), label: t('ui.accept') })) V.act(ctx, 'Contracts.Accept', { id });
      });
    },
    Campaigns(ctx, x, y) {
      const app = ctx.rt.app, defs = ctx.rt.content.campaigns;
      V.pages(ctx, x, y, Object.keys(defs), 4, 98, (id, top) => {
        const code = app.query('Campaigns.CanStart', id);
        const label = code === 'ERR_RUNNING' ? t('ui.running') : V.locked(ctx, defs[id]) || V.money(defs[id].price);
        if (V.card(ctx, id, x, top, { info: V.effects(defs[id].effects), side: t('ui.days', { n: defs[id].days }), label, disabled: code !== 'OK' })) V.act(ctx, 'Campaigns.Start', { id });
      });
    },
    Loans(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, now = app.query('Loans.Current'), defs = rt.content.loans;
      if (now.id) {
        ui.text(t(now.id) + '\n\n' + t('ui.debt', { n: Math.ceil(now.left) }) + '\n' + t('ui.quota', { n: now.daily }), x, y, { size: 14, width: V.WIDTH });
        if (ui.button('repay', x, y + 90, V.WIDTH, 40, t('ui.repay'), { disabled: now.left > app.query('Economy.Cash'), color: C.good })) V.act(ctx, 'Loans.Repay');
        return;
      }
      V.pages(ctx, x, y, Object.keys(defs), 4, 98, (id, top) => {
        const d = defs[id], total = Math.round(d.amount * (1 + d.interest));
        if (V.card(ctx, id, x, top, { info: t('ui.loan_info', { total, daily: Math.ceil(total / d.days) }), side: t('ui.days', { n: d.days }), label: V.locked(ctx, d) || t('ui.borrow', { n: d.amount }), disabled: app.query('Loans.CanTake', id) !== 'OK' })) V.act(ctx, 'Loans.Take', { id });
      });
    },
    Boosts(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, lines = [];
      if (app.isActive('Weather')) lines.push(['ui.forecast', t('ui.forecast_line', { next: t(app.query('Weather.Next')), h: Math.max(1, Math.round(app.query('Weather.Left') / 60)) })]);
      if (app.isActive('Trends')) { const id = app.query('Trends.Recipe'); lines.push(['ui.trend', id ? t(id) + ' (' + t('ui.days', { n: app.query('Trends.Left') }) + ')' : t('ui.no_trend')]); }
      const list = app.query('Boosts.List');
      lines.push(['ui.boosts', list.length ? list.map((b) => t(b.source) + ' (' + t('ui.days', { n: b.days }) + ')\n' + V.effects(b.effects)).join('\n\n') : t('ui.no_boosts')]);
      lines.forEach(([title, text], i) => { ui.text(t(title), x, y + i * 60, { size: 14, color: C.accent }); ui.text(text, x, y + 20 + i * 60, { size: 13, width: V.WIDTH }); });
    },
  };
  TF.panel('office', {
    icon: 'icon.office', needs: ['Economy'],
    draw(ctx, x, y) {
      const items = Object.keys(views).filter(ctx.rt.app.isActive).map((id) => [id, t('ui.office.' + id)]);
      if (items.length) views[V.choice(ctx, x, y, 'office', items)](ctx, x, y + Math.ceil(items.length / 2) * 34 + 8);
    },
  });
})();
