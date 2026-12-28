// Trends: una receta se pone de moda unos días. Se pide más y admite un precio más alto.
(function () {
  'use strict';
  const choose = (m) => {
    const list = m.query('Production.Menu').filter((id) => id !== m.state.recipe);
    if (!list.length) return;
    m.state.recipe = list[Math.floor(m.random() * list.length)];
    m.state.left = m.cfg.days;
    m.emit('Changed', { recipe: m.state.recipe });
  };
  gdjs.TF.module({
    id: 'Trends',
    requires: ['Production'],
    defaults: { days: 3, factor: 2.5 },
    state: () => ({ recipe: '', left: 0 }),
    restored(m) { if (!m.data('recipes')[m.state.recipe]) Object.assign(m.state, { recipe: '', left: 0 }); },
    on: { 'Business.DayEnded'(d, m) { if (--m.state.left <= 0) choose(m); } },
    queries: { Recipe: (a, m) => m.state.recipe, Left: (a, m) => m.state.left, Factor: (id, m) => (id === m.state.recipe ? m.cfg.factor : 1) },
  });
})();
