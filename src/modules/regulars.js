// Regulars: clientes con nombre que vuelven si se les trata bien. Un cliente contento puede hacerse fiel; tiene una bebida favorita,
// vuelve como mucho una vez al día y, cuanto más fiel, más propina deja. Si se va enfadado pierde confianza y puede no volver.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.stat('regulars.chance', 'percent');
  const get = (m, id) => m.state.list.find((p) => p.id === id);
  TF.module({
    id: 'Regulars',
    // happy: satisfacción desde la que un cliente puede hacerse fiel; chance: con qué probabilidad. max: cuántos como mucho.
    // visit: parte de los clientes que entran que son fieles, si queda alguno por venir hoy. tip: propina extra por cada nivel. levels: confianza máxima.
    defaults: { happy: 80, chance: 0.15, max: 12, visit: 0.3, tip: 0.05, levels: 5, names: [] },
    state: () => ({ list: [] }), // { id, name, type, favourite, trust, today, visits }
    restored(m) { m.state.list = m.state.list.filter((p) => m.data('customers')[p.type] && m.data('recipes')[p.favourite]); },
    on: {
      'Customers.Finished'({ type, reason, satisfaction, recipe, person }, m) {
        const p = person && get(m, person);
        if (p) {
          if (reason === 'paid') p.visits++;
          p.trust = Math.min(m.cfg.levels, p.trust + (reason === 'paid' && satisfaction >= m.cfg.happy ? 1 : reason === 'paid' ? 0 : -1));
          if (p.trust > 0) return;
          m.state.list = m.state.list.filter((q) => q !== p);
          m.emit('Lost', { name: p.name });
          return;
        }
        if (reason !== 'paid' || satisfaction < m.cfg.happy || m.state.list.length >= m.cfg.max || m.random() >= m.cfg.chance * (1 + m.bonus('regulars.chance'))) return;
        const free = m.cfg.names.filter((n) => !m.state.list.some((q) => q.name === n));
        if (!free.length) return;
        const name = free[Math.floor(m.random() * free.length)];
        m.state.list.push({ id: m.newId(), name, type, favourite: recipe, trust: 1, today: true, visits: 1 });
        m.emit('Joined', { name, recipe });
      },
      'Business.DayEnded'(d, m) { m.state.list.forEach((p) => { p.today = false; }); },
    },
    commands: {
      // ¿Quien entra ahora es alguien conocido? Devuelve la persona o null, y cuenta como su visita de hoy.
      Visit(a, m) {
        const list = m.state.list.filter((p) => !p.today && m.allowed(m.data('customers')[p.type]));
        if (!list.length || m.random() >= m.cfg.visit) return m.ok(null);
        const p = list[Math.floor(m.random() * list.length)];
        p.today = true;
        return m.ok(p);
      },
    },
    queries: {
      List: (a, m) => m.state.list,
      Get: (id, m) => get(m, id) || null,
      Tip: (id, m) => { const p = get(m, id); return p ? p.trust * m.cfg.tip : 0; },
      Levels: (a, m) => m.cfg.levels,
    },
  });
})();
