// Demand: cuánta gente quiere venir según la hora y el día de la semana, y cuánto apetece todavía cada receta.
//   hours: [[minuto, efecto], ...] en orden; entre dos puntos cambia poco a poco. week: efecto de cada día, de lunes a domingo.
//   Vender mucho lo mismo cansa: se pide menos y una carta repetida atrae menos gente. Cada día se recupera una parte.
(function () {
  'use strict';
  const curve = (points, x) => {
    if (!points.length) return 0;
    const i = points.findIndex((p) => p[0] > x);
    if (i === 0) return points[0][1];
    if (i < 0) return points[points.length - 1][1];
    const [a, va] = points[i - 1], [b, vb] = points[i];
    return va + ((vb - va) * (x - a)) / (b - a);
  };
  const weekday = (m, day) => (day - 1) % (m.cfg.week.length || 1);
  const appetite = (m, id) => (m.state.appetite[id] === undefined ? 1 : m.state.appetite[id]);
  // Lo que cansa la carta: 0 si todo apetece.
  const bored = (m) => {
    const list = m.active('Menu') ? m.query('Menu.List') : m.active('Production') ? m.query('Production.Menu') : [];
    return list.length ? 1 - list.reduce((n, id) => n + appetite(m, id), 0) / list.length : 0;
  };
  // Se guarda lo aplicado: al cargar sigue igual hasta la hora siguiente.
  const apply = (m) => m.setBonus({ 'customers.rate': m.state.rate });
  const refresh = (m) => {
    const minute = m.query('Clock.Minute');
    m.state.hour = Math.floor(minute / 30);
    m.state.rate = Math.round((curve(m.cfg.hours, minute) + (m.cfg.week[weekday(m, m.query('Clock.Day'))] || 0) - bored(m) * m.cfg.variety) * 100) / 100;
    apply(m);
  };
  gdjs.TF.module({
    id: 'Demand',
    requires: ['Clock'],
    optional: ['Menu', 'Production'],
    // tire: apetito que quita cada venta. recover: parte que vuelve cada día. variety: cuánta gente se pierde con una carta aburrida.
    defaults: { hours: [], week: [], tire: 0.012, recover: 0.5, floor: 0.4, variety: 0.5 },
    state: () => ({ appetite: {}, rate: 0, hour: -1 }),
    start: refresh,
    restored(m) { Object.keys(m.state.appetite).forEach((id) => { if (!m.data('recipes')[id]) delete m.state.appetite[id]; }); apply(m); },
    on: {
      'Orders.Served'({ recipe }, m) { m.state.appetite[recipe] = Math.max(m.cfg.floor, appetite(m, recipe) - m.cfg.tire); },
      'Business.DayEnded'(d, m) { Object.keys(m.state.appetite).forEach((id) => { m.state.appetite[id] += (1 - m.state.appetite[id]) * m.cfg.recover; }); },
    },
    queries: {
      Appetite: (id, m) => appetite(m, id), // 1 = apetece como siempre
      Rate: (a, m) => m.state.rate,
      Weekday: (a, m) => weekday(m, m.query('Clock.Day')),
      // Efecto previsto a una hora de hoy, para dibujar la previsión
      At: (minute, m) => curve(m.cfg.hours, minute) + (m.cfg.week[weekday(m, m.query('Clock.Day'))] || 0),
      Hours: (a, m) => m.cfg.hours,
    },
    tick(m) { if (Math.floor(m.query('Clock.Minute') / 30) !== m.state.hour) refresh(m); },
  });
})();
