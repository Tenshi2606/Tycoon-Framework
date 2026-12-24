// Employees: personal contratado. Un puesto nuevo es una entrada en "employees" con sus tareas, en orden de prioridad.
// Este módulo solo busca trabajo, mueve y paga. Qué hace cada tarea está en tasks.js (TF.task).
//   Contrato de una tarea:
//     needs: módulos que usa; si falta alguno, la tarea no se hace.
//     find(m) -> [{ ref, at: [x, y], goals, exact }]  trabajos que hay ahora. at: celda que cuenta para la zona de trabajo.
//     valid(m, job) -> ¿sigue teniendo sentido?
//     arrive(m, job) -> al llegar: { goals } para ir a otro sitio, 'stay' para seguir ahí o null si ha terminado.
//     cancel(m, job)  opcional: se llama si hay que dejarlo a medias.
//   job: { task, ref, stage, carry }   carry = id del dibujo que lleva en la mano.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.tasks = {};
  TF.task = function (id, def) {
    TF.tasks[id] = def;
    const optional = TF.modules.Employees.optional;
    def.needs.forEach((n) => { if (optional.indexOf(n) < 0) optional.push(n); });
  };
  TF.contentType('employees', { hire: 'number', wage: 'number', speed: 'number', tasks: 'list:tasks', level: 'number?' });
  TF.stat('employees.speed', 'percent');
  TF.stat('employees.slots', 'number');

  const get = (m, id) => m.state.list.find((e) => e.id === id);
  const slots = (m) => m.cfg.slots + m.bonus('employees.slots');
  const wages = (m) => m.state.list.reduce((n, e) => n + m.data('employees')[e.type].wage, 0);
  const inZone = (e, [x, y]) => !e.zone || (x >= e.zone[0] && y >= e.zone[1] && x < e.zone[0] + e.zone[2] && y < e.zone[1] + e.zone[3]);
  const quit = (m, e) => {
    const T = e.job && TF.tasks[e.job.task], job = e.job;
    e.job = null;
    if (T && T.cancel) T.cancel(m, job);
    m.call('Agents.Stop', { id: e.id });
  };
  const go = (m, e, to) => {
    const speed = m.data('employees')[e.type].speed * (1 + m.bonus('employees.speed'));
    return m.call('Agents.MoveTo', { id: e.id, goals: to.goals, near: !to.exact, speed }).ok;
  };
  const search = (m, e) => {
    for (const task of m.data('employees')[e.type].tasks) {
      const T = TF.tasks[task];
      if (!T.needs.every(m.active)) continue;
      const taken = (j) => m.state.list.some((o) => o.job && o.job.task === task && (o.job.ref === j.ref || (j.spot && o.job.spot === j.spot)));
      const found = T.find(m).find((j) => inZone(e, j.at) && !taken(j) && go(m, e, j));
      if (found) { e.job = { task, ref: found.ref, spot: found.spot || 0, stage: 0, carry: '' }; return; }
    }
  };

  TF.module({
    id: 'Employees',
    requires: ['Clock', 'World', 'Economy', 'Agents'],
    defaults: { slots: 3 },
    state: () => ({ list: [] }), // { id, type, zone: [x, y, ancho, alto] | null, job }
    restored(m) {
      m.state.list = m.state.list.filter((e) => {
        if (m.data('employees')[e.type]) { if (e.job && !TF.tasks[e.job.task]) e.job = null; return true; }
        m.warn('Se quita ' + e.type + ' de la partida: ya no existe');
        m.call('Agents.Remove', { id: e.id });
        return false;
      });
    },
    on: {
      'Business.DayEnding'(d, m) {
        // Como el resto de gastos fijos, nunca deja la caja en negativo.
        const amount = Math.min(wages(m), m.query('Economy.Cash'));
        if (amount) m.call('Economy.Debit', { amount, reason: 'wages' });
      },
    },
    commands: {
      Hire({ type }, m) {
        const def = m.data('employees')[type];
        if (!def) return m.fail('ERR_UNKNOWN_DEF');
        if (!m.allowed(def)) return m.fail('ERR_LEVEL');
        if (m.state.list.length >= slots(m)) return m.fail('ERR_NO_SLOTS');
        const paid = m.call('Economy.Debit', { amount: def.hire, reason: 'hiring' });
        if (!paid.ok) return paid;
        const [x, y] = m.query('World.Door'), id = m.call('Agents.Spawn', { look: type, x, y }).value;
        m.state.list.push({ id, type, zone: null, job: null });
        m.emit('Hired', { id, type });
        return m.ok(id);
      },
      Fire({ id }, m) {
        const e = get(m, id);
        if (!e) return m.fail('ERR_UNKNOWN_ID');
        quit(m, e);
        m.state.list = m.state.list.filter((o) => o.id !== id);
        m.call('Agents.Remove', { id });
        return m.ok();
      },
      // zone: [x, y, ancho, alto], o null para todo el local
      SetZone({ id, zone }, m) {
        const e = get(m, id);
        if (!e) return m.fail('ERR_UNKNOWN_ID');
        e.zone = zone || null;
        return m.ok();
      },
    },
    queries: { List: (a, m) => m.state.list, Slots: (a, m) => slots(m), Wages: (a, m) => wages(m) },
    tick(m) {
      const [dx, dy] = m.query('World.Door');
      m.state.list.forEach((e) => {
        const a = m.query('Agents.Get', e.id);
        if (e.job && !TF.tasks[e.job.task].valid(m, e.job)) quit(m, e);
        if (!e.job) search(m, e);
        else if (!a.path.length) {
          const next = TF.tasks[e.job.task].arrive(m, e.job);
          if (!next) e.job = null;
          else if (next.goals) { e.job.stage++; if (!go(m, e, next)) quit(m, e); }
        }
        // Si alguien le pone un mueble encima estando parado, vuelve a la entrada.
        if (!e.job && !a.path.length && m.query('World.At', [Math.round(a.x), Math.round(a.y)])) m.call('Agents.MoveTo', { id: e.id, goals: [[dx, dy]] });
      });
    },
  });
})();
