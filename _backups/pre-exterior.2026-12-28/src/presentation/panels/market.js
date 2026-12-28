// Mercado: precios de compra, rivales, cuentas del día y clientela. Cada apartado aparece si su módulo está activo.
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t, C = TF.theme, V = TF.view;
  const percent = (n) => Math.round(n * 100);
  const views = {
    Market: { name: 'prices', draw(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, news = app.query('Market.News'), cycle = app.query('Market.Cycle'), defs = rt.content.items;
      ui.text(news.id ? t(news.id) + ' (' + t('ui.days', { n: news.days }) + ')' : t('ui.no_news'), x, y, { size: 12, width: V.WIDTH, color: news.id ? C.accent : C.dim });
      if (cycle.id) {
        ui.text(t('ui.cycle') + ': ' + t(cycle.id) + ' (' + t('ui.days', { n: cycle.days }) + ')', x, y + 32, { size: 12, width: V.WIDTH });
        if (ui.inside(x, y + 28, V.WIDTH, 20)) ui.tip(V.effects(rt.content.cycles[cycle.id].effects || {}) || t('ui.no_effect'));
      }
      V.pages(ctx, x, y + 54, Object.keys(defs).filter((id) => app.allowed(defs[id])), 8, 58, (id, top) => {
        const now = app.query('Market.Factor', id), past = app.query('Market.History', id), before = past.length > 1 ? past[past.length - 2] : 1, trend = now > before * 1.04 ? 'up' : now < before * 0.96 ? 'down' : 'flat';
        ui.box(x, top, V.WIDTH, 54, C.panelLight);
        ui.sprite('mk' + id, id, x + 6, top + 11, { scale: 2 });
        ui.text(t(id), x + 44, top + 5, { size: 13 });
        ui.text(percent(now) + '%', x + 44, top + 22, { size: 14, color: now > 1.15 ? C.bad : now < 0.9 ? C.good : C.text });
        ui.text(t('ui.price.' + trend), x + 44, top + 39, { size: 10, color: trend === 'up' ? C.bad : trend === 'down' ? C.good : C.dim });
        // Últimos días: la altura es el precio
        const most = Math.max(1.5, now, ...past);
        past.concat(now).slice(-10).forEach((f, i) => { const h = Math.max(2, (30 * f) / most); ui.box(x + 124 + i * 10, top + 44 - h, 8, h, f > 1.15 ? C.bad : f < 0.9 ? C.good : C.dim); });
        if (ui.inside(x, top, V.WIDTH, 54)) ui.tip(t('ui.price_now', { n: percent(now) }));
      });
    } },
    Rivals: { name: 'rivals', draw(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, mine = app.query('Rivals.Mine'), list = app.query('Rivals.List');
      ui.box(x, y, V.WIDTH, 66, C.panelLight);
      ui.text(t('ui.share', { n: percent(mine.share) }), x + 8, y + 5, { size: 14, color: C.accent });
      ui.bar(x + 8, y + 24, V.WIDTH - 16, 8, mine.share, C.accent);
      ui.text(t('ui.you_line', { quality: mine.quality, price: percent(mine.price) }) + '\n' + t('ui.share_effect', { n: (mine.rate > 0 ? '+' : '') + percent(mine.rate) }), x + 8, y + 35, { size: 11, color: C.dim });
      V.pages(ctx, x, y + 74, list.map((r) => r.id), 5, 98, (id, top) => {
        const r = list.find((o) => o.id === id), open = !r.wait && !r.owned;
        const info = r.owned ? t('ui.rival_owned') : r.wait ? t('ui.rival_wait', { n: r.wait }) : t('ui.rival_line', { quality: r.quality, price: percent(r.price) }) + (r.promo ? '\n' + t('ui.rival_promo') : '');
        if (V.card(ctx, id, x, top, { info, side: open ? percent(r.share) + '%' : '', label: r.owned ? '+' + V.money(rt.content.rivals[id].income || 0) : t('ui.buy_rival', { n: r.cost }), disabled: !open || r.cost > app.query('Economy.Cash') })) V.act(ctx, 'Rivals.Buy', { id });
      });
    } },
    Finance: { name: 'bills', draw(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, tax = app.query('Finance.Tax'), debt = Math.ceil(app.query('Finance.Debt'));
      const loan = app.isActive('Loans') ? app.query('Loans.Current') : {};
      const bills = [['rent', app.query('Finance.Rent')], ['power', app.query('Finance.Power')], ['wages', app.isActive('Employees') ? app.query('Employees.Wages') : 0], ['loan', loan.id ? Math.min(loan.daily, loan.left) : 0], ['debt', debt]].filter(([k, n]) => n || k === 'rent');
      const row = (text, n, i, color) => { ui.text(text, x, y + i * 24, { size: 14 }); ui.text(V.money(n), x, y + i * 24, { size: 14, width: V.WIDTH, align: 'right', color }); };
      bills.forEach(([k, n], i) => row(t('ui.bill.' + k), n, i, k === 'debt' ? C.bad : undefined));
      row(t('ui.bill.total'), bills.reduce((s, b) => s + b[1], 0), bills.length + 0.3, C.accent);
      row(t('ui.bill.taxes', { n: tax.days }), tax.amount, bills.length + 1.6);
      ui.text(t('ui.bill.tip'), x, y + (bills.length + 3) * 24, { size: 12, width: V.WIDTH, color: C.dim });
    } },
    Demand: { name: 'demand', draw(ctx, x, y) {
      const { ui, rt } = ctx, app = rt.app, hours = app.query('Demand.Hours'), now = app.query('Clock.Minute');
      ui.text(t('ui.demand_today', { day: t('ui.weekday.' + app.query('Demand.Weekday')) }), x, y, { size: 13, width: V.WIDTH, color: C.accent });
      const bars = 12, from = hours.length ? hours[0][0] : 0, to = hours.length ? hours[hours.length - 1][0] : 1, w = Math.floor(V.WIDTH / bars);
      for (let i = 0; i < bars; i++) {
        const minute = from + ((to - from) * (i + 0.5)) / bars, h = Math.max(3, 34 * (1 + app.query('Demand.At', minute))), here = now >= from + ((to - from) * i) / bars && now < from + ((to - from) * (i + 1)) / bars;
        ui.box(x + i * w, y + 82 - h, w - 3, h, here ? C.accent : C.button);
        if (i % 3 === 0) ui.text(String(Math.floor(minute / 60) % 24).padStart(2, '0') + 'h', x + i * w, y + 86, { size: 10, color: C.dim });
      }
      ui.text(t('ui.appetite'), x, y + 106, { size: 13, color: C.accent });
      if (ui.inside(x, y + 100, V.WIDTH, 24)) ui.tip(t('ui.tip.appetite'));
      const trend = app.isActive('Trends') ? app.query('Trends.Recipe') : '';
      V.pages(ctx, x, y + 126, app.query('Production.Menu'), 8, 30, (id, top) => {
        const a = app.query('Demand.Appetite', id);
        ui.sprite('ap' + id, id, x, top, { scale: 1.5 });
        ui.text(t(id) + (id === trend ? ' *' : ''), x + 30, top + 1, { size: 12, color: id === trend ? C.accent : undefined });
        ui.bar(x + 30, top + 16, V.WIDTH - 30, 8, a, a < 0.6 ? C.bad : C.good);
      });
    } },
  };
  views.Regulars = { name: 'regulars', draw(ctx, x, y) {
    const { ui, rt } = ctx, app = rt.app, list = app.query('Regulars.List'), levels = app.query('Regulars.Levels');
    if (!list.length) { ui.text(t('ui.no_regulars'), x, y, { size: 13, width: V.WIDTH, color: C.dim }); return; }
    V.pages(ctx, x, y, list.map((p) => p.id), 8, 58, (id, top) => {
      const p = list.find((q) => q.id === id);
      ui.box(x, top, V.WIDTH, 54, C.panelLight);
      ui.sprite('rg' + id, p.type + '.idle', x + 4, top + 8, { scale: 1.25 });
      ui.text(p.name, x + 48, top + 5, { size: 14 });
      ui.sprite('rf' + id, p.favourite, x + 48, top + 22, { scale: 1.5 });
      for (let i = 0; i < levels; i++) ui.sprite('rh' + id + i, 'fx.heart', x + 80 + i * 18, top + 27, { scale: 2, opacity: i < p.trust ? 255 : 60 });
      ui.text(t(p.today ? 'ui.visited' : 'ui.visits', { n: p.visits }), x, top + 6, { size: 11, width: V.WIDTH - 8, align: 'right', color: p.today ? C.good : C.dim });
      if (ui.inside(x, top, V.WIDTH, 54)) ui.tip(t('ui.tip.regular', { name: p.name, recipe: t(p.favourite), n: Math.round(app.query('Regulars.Tip', id) * 100) }));
    });
  } };
  TF.panel('market', {
    icon: 'icon.market', needs: ['Economy'],
    draw(ctx, x, y) {
      const items = Object.keys(views).filter(ctx.rt.app.isActive).map((id) => [id, t('ui.market.' + views[id].name)]);
      if (items.length) views[V.choice(ctx, x, y, 'market', items)].draw(ctx, x, y + Math.ceil(items.length / 2) * 34 + 8);
    },
  });
})();
