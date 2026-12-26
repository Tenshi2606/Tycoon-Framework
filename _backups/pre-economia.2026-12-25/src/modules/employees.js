// Employees: personal contratado y, si el juego lo usa, el dueño (Owner). Un puesto nuevo es una entrada en "employees" con sus tareas, en orden de prioridad.
// Este módulo solo busca trabajo, mueve, cansa, enseña y paga. Qué hace cada tarea está en tasks.js (TF.task).
//   Contrato de una tarea:
//     needs: módulos que usa; si falta alguno, la tarea no se hace.
//     find(m, e) -> [{ ref, at: [x, y], goals, exact, spot }]  trabajos que hay ahora. at: celda que cuenta para la zona de trabajo.
//     valid(m, job) -> ¿sigue teniendo sentido?
//     arrive(m, job, e) -> al llegar: { goals } para ir a otro sitio, 'stay' para seguir ahí o null si ha terminado.
//     cancel(m, job)  opcional: se llama si hay que dejarlo a medias.
//     next  opcional: tarea que sigue cuando se hace por encargo (Assign).
//   job: { task, ref, stage, carry, own }   carry = id del dibujo que lleva en la mano. own = encargo del jugador.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.tasks = {};
  TF.task = function (id, def) {
    TF.tasks[id] = def;
    const optional = TF.modules.Employees.optional;
    def.needs.forEach((n) => { if (optional.indexOf(n) < 0) optional.push(n); });
  };
  // owner: es el dueño; no se contrata, no cobra y no ocupa puesto.
  TF.contentType('employees', { hire: 'number', wage: 'number', speed: 'number', tasks: 'list:tasks', owner: 'boolean?' }, 'walk');
  TF.stat('employees.speed', 'percent');
  TF.stat('employees.slots', 'number');

  const get = (m, id) => m.state.list.find((e) => e.id === id);
  const defOf = (m, e) => m.data('employees')[e.type];
  const slots = (m) => m.cfg.slots + m.bonus('employees.slots');
  const staff = (m) => m.state.list.filter((e) => !defOf(m, e).owner);
  const wages = (m) => staff(m).reduce((n, e) => n + defOf(m, e).wage, 0);
  const skill = (m, e) => m.cfg.skills.filter((xp) => e.xp >= xp).length;
  const trainCost = (m, e) => m.cfg.trainCost * skill(m, e);
  const inZone = (e, [x, y]) => !e.zone || (x >= e.zone[0] && y >= e.zone[1] && x < e.zone[0] + e.zone[2] && y < e.zone[1] + e.zone[3]);
  const learn = (m, e, xp) => {
    const before = skill(m, e);
    e.xp += xp;
    if (skill(m, e) > before) m.emit('Improved', { id: e.id, type: e.type, level: skill(m, e) });
  };
  // Un encargo hecho a medias continúa con la tarea siguiente: preparar y después servir.
  const follow = (m, job) => {
    const T = TF.tasks[job.task], e = job.own && T.next && m.state.list.find((o) => o.job === job);
    if (e) e.queue.unshift({ task: T.next, ref: job.ref, left: m.cfg.patience });
  };
  const quit = (m, e) => {
    const T = e.job && TF.tasks[e.job.task], job = e.job;
    e.job = null;
    if (T && T.cancel) T.cancel(m, job);
    m.call('Agents.Stop', { id: e.id });
  };
  const go = (m, e, to) => {
    const speed = defOf(m, e).speed * (1 + m.bonus('employees.speed')) * (1 + m.cfg.skillSpeed * (skill(m, e) - 1)) * (e.energy > 0 ? 1 : m.cfg.tiredSpeed);
    return m.call('Agents.MoveTo', { id: e.id, goals: to.goals, near: !to.exact, speed }).ok;
  };
  const start = (m, e, task, ref) => {
    const T = TF.tasks[task];
    if (!T.needs.every(m.active)) return false;
    const taken = (j) => m.state.list.some((o) => o.job && o.job.task === task && (o.job.ref === j.ref || (j.spot && o.job.spot === j.spot)));
    // Un encargo del jugador no mira la zona: lo pide a alguien concreto.
    const found = T.find(m, e).find((j) => (ref === undefined ? inZone(e, j.at) : j.ref === ref) && !taken(j) && go(m, e, j));
    if (found) e.job = { task, ref: found.ref, spot: found.spot || 0, stage: 0, carry: '', own: ref !== undefined };
    return !!found;
  };
  const search = (m, e) => {
    e.queue = e.queue.filter((q) => TF.tasks[q.task] && --q.left > 0);
    const at = e.queue.findIndex((q) => start(m, e, q.task, q.ref));
    if (at >= 0) { e.queue.splice(at, 1); return; }
    if (e.energy < m.cfg.tired && start(m, e, 'rest')) return;
    if (e.auto) defOf(m, e).tasks.some((task) => start(m, e, task));
  };
  const join = (m, type, name, look, free) => {
    const [x, y] = free || m.query('World.Door'), id = m.call('Agents.Spawn', { look: look || type, x, y }).value;
    m.state.list.push({ id, type, name: name || '', zone: null, job: null, queue: [], auto: true, xp: 0, energy: 100 });
    return id;
  };

  TF.module({
    id: 'Employees',
    version: 2,
    migrations: { 2: (s) => { s.list.forEach((e) => { Object.assign(e, { name: '', queue: [], auto: true, xp: 0, energy: 100 }); if (e.job) e.job.own = false; }); return s; } },
    requires: ['Clock', 'World', 'Economy', 'Agents'],
    // skills: trabajos hechos para llegar a cada nivel; skillSpeed: rapidez que da cada uno. effort: energía que gasta un trabajo (0 = no se cansan).
    // patience: ticks que espera un encargo que todavía no se puede hacer.
    defaults: { slots: 3, skills: [0, 20, 60, 140, 300], skillSpeed: 0.08, trainCost: 60, effort: 3, tired: 25, rested: 90, tiredSpeed: 0.6, patience: 300 },
    state: () => ({ list: [] }), // { id, type, name, zone: [x, y, ancho, alto] | null, job, queue, auto, xp, energy }
    restored(m) {
      m.state.list = m.state.list.filter((e) => {
        if (defOf(m, e)) { if (e.job && !TF.tasks[e.job.task]) e.job = null; return true; }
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
      'Business.DayEnded'(d, m) { m.state.list.forEach((e) => { e.energy = 100; }); },
    },
    commands: {
      Hire({ type }, m) {
        const def = m.data('employees')[type];
        if (!def || def.owner) return m.fail('ERR_UNKNOWN_DEF');
        if (m.blocked(def)) return m.fail(m.blocked(def));
        if (staff(m).length >= slots(m)) return m.fail('ERR_NO_SLOTS');
        const paid = m.call('Economy.Debit', { amount: def.hire, reason: 'hiring' });
        if (!paid.ok) return paid;
        const id = join(m, type);
        m.emit('Hired', { id, type });
        return m.ok(id);
      },
      // Se incorpora sin contratar: el dueño o quien ya trabaja al empezar la partida.
      Join({ type, name, look, at }, m) {
        return m.data('employees')[type] ? m.ok(join(m, type, name, look, at)) : m.fail('ERR_UNKNOWN_DEF');
      },
      Fire({ id }, m) {
        const e = get(m, id);
        if (!e) return m.fail('ERR_UNKNOWN_ID');
        if (defOf(m, e).owner) return m.fail('ERR_OWNER');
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
      // auto: busca trabajo por su cuenta. Si no, solo hace lo que se le encarga.
      SetAuto({ id, auto }, m) {
        const e = get(m, id);
        if (!e) return m.fail('ERR_UNKNOWN_ID');
        e.auto = !!auto;
        return m.ok();
      },
      // Encarga un trabajo concreto. Sin id, a quien sepa hacerlo y tenga menos pendiente.
      Assign({ id, task, ref }, m) {
        if (m.state.list.some((e) => (e.job && e.job.task === task && e.job.ref === ref) || e.queue.some((q) => q.task === task && q.ref === ref))) return m.ok();
        const able = m.state.list.filter((e) => (!id || e.id === id) && defOf(m, e).tasks.indexOf(task) >= 0);
        const load = (e) => e.queue.length + (e.job ? 1 : 0);
        const e = able.sort((a, b) => load(a) - load(b))[0];
        if (!e) return m.fail('ERR_NOBODY');
        e.queue.push({ task, ref, left: m.cfg.patience });
        return m.ok(e.id);
      },
      // Manda a alguien a una celda; lo que lleve en la mano, primero lo entrega.
      Walk({ id, x, y }, m) {
        const e = get(m, id);
        if (!e) return m.fail('ERR_UNKNOWN_ID');
        if (e.job && e.job.stage) return m.fail('ERR_BUSY');
        if (!m.query('World.Reachable', [x, y])) return m.fail('ERR_NO_PATH');
        quit(m, e);
        e.queue = [];
        go(m, e, { goals: [[x, y]], exact: true });
        return m.ok();
      },
      Train({ id }, m) {
        const e = get(m, id);
        if (!e) return m.fail('ERR_UNKNOWN_ID');
        const now = skill(m, e);
        if (now >= m.cfg.skills.length) return m.fail('ERR_MAX_LEVEL');
        const paid = m.call('Economy.Debit', { amount: trainCost(m, e), reason: 'training' });
        if (paid.ok) learn(m, e, m.cfg.skills[now] - e.xp);
        return paid;
      },
    },
    queries: {
      List: (a, m) => m.state.list,
      Slots: (a, m) => slots(m),
      Staff: (a, m) => staff(m).length,
      Wages: (a, m) => wages(m),
      Skill: (id, m) => { const e = get(m, id); return e ? skill(m, e) : 0; },
      // ¿Hay alguien que haga esta tarea solo y cuya zona incluya esa celda?
      Covers: ({ task, at }, m) => m.state.list.some((e) => e.auto && defOf(m, e).tasks.indexOf(task) >= 0 && inZone(e, at)),
      TrainCost: (id, m) => { const e = get(m, id); return e && skill(m, e) < m.cfg.skills.length ? trainCost(m, e) : 0; },
    },
    tick(m) {
      const standing = {};
      m.state.list.forEach((e) => {
        const a = m.query('Agents.Get', e.id);
        if (e.job && !TF.tasks[e.job.task].valid(m, e.job)) { follow(m, e.job); quit(m, e); }
        // Un encargo del jugador interrumpe el descanso; si le cortan el camino, deja la tarea en vez de hacerla desde lejos.
        if (e.job && (a.lost || (e.job.task === 'rest' && e.queue.length))) quit(m, e);
        if (!e.job && (!a.path.length || !e.queue.length)) search(m, e);
        else if (e.job && !a.path.length) {
          const next = TF.tasks[e.job.task].arrive(m, e.job, e);
          if (!next) { if (e.job.task !== 'rest') { learn(m, e, 1); e.energy = Math.max(0, e.energy - m.cfg.effort); } e.job = null; }
          else if (next.goals) { e.job.stage++; if (!go(m, e, next)) quit(m, e); }
        }
        if (e.job || a.path.length) return;
        // Quien no hace nada deja libres los asientos y no se pone encima de otro.
        const here = [Math.round(a.x), Math.round(a.y)], k = here.join();
        if (m.query('World.Blocked', here) || standing[k]) {
          const free = m.query('World.Nearest', { from: here, avoid: [here, m.query('World.Door')].concat(Object.values(standing)) });
          m.call('Agents.MoveTo', { id: e.id, goals: [free] });
          standing[free.join()] = free;
        } else standing[k] = here;
      });
    },
  });
})();
