// Menu: la carta. Decide qué recetas se ofrecen y a qué precio. El precio de la definición es el recomendado.
(function () {
  'use strict';
  const TF = gdjs.TF;
  const price = (m, id) => m.state.prices[id] || m.data('recipes')[id].price;
  TF.module({
    id: 'Menu',
    requires: ['Production'],
    defaults: { maxFactor: 2.5 }, // precio máximo respecto al recomendado
    state: () => ({ off: {}, prices: {} }),
    restored(m) { [m.state.off, m.state.prices].forEach((map) => Object.keys(map).forEach((id) => { if (!m.data('recipes')[id]) delete map[id]; })); },
    commands: {
      SetPrice({ recipe, price: value }, m) {
        const def = m.data('recipes')[recipe];
        if (!def) return m.fail('ERR_UNKNOWN_DEF');
        if (!Number.isInteger(value) || value < 1 || value > def.price * m.cfg.maxFactor) return m.fail('ERR_INVALID_ARGUMENT');
        if (value === def.price) delete m.state.prices[recipe]; else m.state.prices[recipe] = value;
        return m.ok();
      },
      SetEnabled({ recipe, enabled }, m) {
        if (!m.data('recipes')[recipe]) return m.fail('ERR_UNKNOWN_DEF');
        if (enabled) delete m.state.off[recipe]; else m.state.off[recipe] = true;
        return m.ok();
      },
    },
    queries: {
      List: (a, m) => m.query('Production.Menu').filter((id) => !m.state.off[id]),
      Enabled: (id, m) => !m.state.off[id],
      Price: (id, m) => price(m, id),
      // 1 = precio recomendado; menos de 1 = caro
      Value: (id, m) => m.data('recipes')[id].price / price(m, id),
    },
  });
})();
