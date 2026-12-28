// Kernel de Tycoon Framework: registro de módulos, commands/queries, eventos, ticks y snapshots.
// No conoce GDevelop ni ningún juego: se puede ejecutar en las pruebas sin motor (tools/test.js).
// Contrato de un módulo: docs/08-guias/crear-un-modulo.md
(function () {
  'use strict';
  const TF = (gdjs.TF = {
    version: '0.6.0',
    modules: {}, // id -> definición (la registra TF.module)
    contentTypes: {}, // tipo -> esquema (lo registra TF.contentType)
    contentArt: {}, // tipo -> dibujos que necesita: 'one' (su id), 'walk' (id.idle e id.walk) o 'none'
    stats: {}, // bonificación -> unidad (la registra TF.stat)
    screens: {}, // id -> pantalla (la registra TF.screen, solo presentación)
  });
  const SNAPSHOT_FORMAT = 1;
  const MAX_TICKS_PER_FRAME = 20;
  const MAX_LOG = 200;
  const clone = (v) => JSON.parse(JSON.stringify(v));

  TF.module = function (def) {
    if (TF.modules[def.id]) throw new Error('Módulo duplicado: ' + def.id);
    TF.modules[def.id] = Object.assign(
      { version: 1, requires: [], optional: [], emits: [], defaults: {}, commands: {}, queries: {}, on: {}, migrations: {} },
      def
    );
  };
  TF.contentType = function (type, schema, art) { TF.contentTypes[type] = schema; TF.contentArt[type] = art || 'one'; };
  // Valor que se puede bonificar con datos ("effects"). unit: 'percent' (0.1 = +10 %) o 'number'.
  TF.stat = function (id, unit) { TF.stats[id] = unit; };

  // Registro de diagnóstico común (kernel, traducciones y presentación).
  TF.log = {
    entries: [], errors: 0, warnings: 0, seen: {},
    write(level, source, text) {
      this.entries.push({ level, source, text });
      if (this.entries.length > MAX_LOG) this.entries.shift();
      if (level === 'error') this.errors++;
      if (level === 'warn') this.warnings++;
      (console[level] || console.log).call(console, '[TF:' + source + '] ' + text);
    },
    // Para avisos que se repetirían cada fotograma.
    once(level, source, text) {
      if (this.seen[source + text]) return;
      this.seen[source + text] = true;
      this.write(level, source, text);
    },
  };

  // Orden de arranque: dependencias primero. Devuelve { order, errors }.
  TF.resolveModules = function (wanted) {
    const order = [], errors = [], mark = {};
    const visit = (id, from) => {
      if (mark[id] === 'done') return;
      if (mark[id] === 'open') { errors.push('Dependencia circular en ' + from + ' -> ' + id); return; }
      const def = TF.modules[id];
      if (!def) { errors.push('El módulo ' + id + ' no existe (lo pide ' + from + ')'); return; }
      mark[id] = 'open';
      def.requires.forEach((r) => {
        if (wanted.indexOf(r) < 0) errors.push(id + ' necesita ' + r + ', que no está activo en el perfil');
        else visit(r, id);
      });
      def.optional.forEach((r) => { if (wanted.indexOf(r) >= 0) visit(r, id); });
      mark[id] = 'done';
      order.push(id);
    };
    wanted.forEach((id) => visit(id, 'el perfil'));
    return { order, errors };
  };

  // Una partida en marcha. profile y content son datos ya leídos; nunca se modifican.
  // setup: lo que el jugador elige al crear la partida ({ company, role, ... }); lo lee el módulo que lo necesite en m.setup.
  TF.createApp = function (profile, content, seed, setup) {
    const wanted = Object.keys(profile.modules).filter((id) => profile.modules[id].enabled !== false);
    const resolved = TF.resolveModules(wanted);
    const errors = resolved.errors.concat(TF.validateContent(content));
    if (errors.length) {
      errors.forEach((e) => TF.log.write('error', 'Boot', e));
      return { errors };
    }

    const mods = {};
    let queue = [];
    const core = { nextId: 1, rng: (seed === undefined ? Date.now() : seed) >>> 0 };
    const app = { profile, content, errors: [], order: resolved.order, listeners: [], paused: false, acc: 0 };
    const bonuses = {}, gates = []; // no se guardan: cada módulo los repone en start() y restored()

    const guard = (id, what, fn) => {
      try { return fn(); } catch (e) {
        TF.log.once('error', id, 'Fallo en ' + what + ': ' + (e && e.stack || e));
        return undefined;
      }
    };
    const find = (kind, name) => {
      const dot = name.indexOf('.'), m = mods[name.slice(0, dot)];
      const fn = m && m.def[kind][name.slice(dot + 1)];
      return fn ? { m, fn } : null;
    };

    app.isActive = (id) => !!mods[id];
    // Suma de lo que todos los módulos aportan a un valor registrado con TF.stat.
    app.bonus = function (stat) {
      if (!TF.stats[stat]) TF.log.once('error', 'Kernel', 'Bonificación sin registrar: ' + stat);
      return Object.keys(bonuses).reduce((n, id) => n + (bonuses[id][stat] || 0), 0);
    };
    // ¿Por qué no se puede usar todavía esta definición? '' si se puede. Lo deciden los módulos que añaden una condición (nivel, investigación).
    app.blocked = (def) => { for (const gate of gates) { const why = gate(def); if (why) return why; } return ''; };
    app.allowed = (def) => !app.blocked(def);
    // Command: pide un cambio al módulo dueño. Siempre devuelve { ok, code, value }.
    app.call = function (name, args) {
      const f = find('commands', name);
      if (!f) {
        TF.log.once('error', 'Kernel', 'Command desconocido o módulo inactivo: ' + name);
        return { ok: false, code: 'ERR_UNKNOWN_COMMAND' };
      }
      return guard(f.m.id, name, () => f.fn(args || {}, f.m)) || { ok: false, code: 'ERR_EXCEPTION' };
    };
    // Query: lee sin cambiar nada. Lo que devuelve es de solo lectura.
    app.query = function (name, args) {
      const f = find('queries', name);
      if (!f) { TF.log.once('error', 'Kernel', 'Query desconocida o módulo inactivo: ' + name); return undefined; }
      return guard(f.m.id, name, () => f.fn(args, f.m));
    };
    app.emit = (type, data) => { queue.push({ type, data: data || {} }); };
    // Entrega lo publicado hasta ahora; lo que publiquen los receptores espera a la siguiente entrega.
    app.flush = function () {
      const now = queue;
      queue = [];
      now.forEach((ev) => {
        app.order.forEach((id) => {
          const h = mods[id].def.on[ev.type];
          if (h) guard(id, 'on ' + ev.type, () => h(ev.data, mods[id]));
          const any = mods[id].def.on['*']; // recibe todos: (datos, m, tipo)
          if (any) guard(id, 'on *', () => any(ev.data, mods[id], ev.type));
        });
        app.listeners.forEach((l) => l(ev));
      });
    };
    app.tick = function () {
      app.flush();
      app.order.forEach((id) => {
        const m = mods[id];
        if (m.def.tick) guard(id, 'tick', () => m.def.tick(m));
      });
    };
    // Avanza con el tiempo real del fotograma. El resto del framework solo cuenta ticks.
    app.update = function (seconds) {
      app.flush();
      const speed = app.paused ? 0 : app.query('Clock.Speed');
      const rate = app.query('Clock.TicksPerSecond');
      app.acc += seconds * speed * rate;
      let n = Math.min(MAX_TICKS_PER_FRAME, Math.floor(app.acc + 1e-9));
      app.acc = Math.min(1, Math.max(0, app.acc - n));
      while (n-- > 0) app.tick();
    };
    // Azar propio, guardado con la partida: la misma semilla repite la misma partida.
    app.random = function () {
      core.rng = (core.rng + 0x6d2b79f5) >>> 0;
      let t = core.rng;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    app.snapshot = function () {
      app.flush(); // los eventos no se guardan: se entregan antes
      const out = { format: SNAPSHOT_FORMAT, profile: profile.id, core: clone(core), modules: {} };
      app.order.forEach((id) => { out.modules[id] = { version: mods[id].def.version, state: clone(mods[id].state) }; });
      return out;
    };
    // Prepara todo antes de tocar la partida: si algo no se puede leer, no cambia nada.
    app.restore = function (snap) {
      if (!snap || snap.format !== SNAPSHOT_FORMAT || snap.profile !== profile.id) return { ok: false, code: 'ERR_BAD_SAVE' };
      const states = {};
      for (const id of app.order) {
        const saved = snap.modules[id];
        const def = mods[id].def;
        if (!saved) { states[id] = def.state ? def.state(mods[id]) : {}; continue; } // módulo añadido después de guardar
        if (saved.version > def.version) return { ok: false, code: 'ERR_NEWER_SAVE' };
        let s = clone(saved.state);
        for (let v = saved.version + 1; v <= def.version; v++) {
          if (!def.migrations[v]) return { ok: false, code: 'ERR_NO_MIGRATION' };
          s = def.migrations[v](s);
        }
        states[id] = s;
      }
      queue = [];
      app.acc = 0;
      Object.assign(core, clone(snap.core));
      app.order.forEach((id) => { mods[id].state = states[id]; mods[id].tmp = {}; });
      app.order.forEach((id) => { const d = mods[id].def; if (d.restored) guard(id, 'restored', () => d.restored(mods[id])); });
      return { ok: true, code: 'OK' };
    };

    app.order.forEach((id) => {
      const def = TF.modules[id];
      const allowed = [id].concat(def.requires, def.optional);
      const declared = (name) => {
        const other = name.slice(0, name.indexOf('.'));
        if (allowed.indexOf(other) < 0) TF.log.once('error', id, 'Usa ' + name + ' sin declarar ' + other + ' en requires/optional');
      };
      mods[id] = {
        id, def, app, setup: setup || {},
        cfg: Object.assign({}, def.defaults, profile.modules[id].config),
        state: {}, // se guarda: solo datos JSON
        tmp: {}, // no se guarda: se reconstruye en restored()
        data: (type) => content[type] || {},
        ok: (value) => ({ ok: true, code: 'OK', value }),
        fail: (code) => ({ ok: false, code }),
        call: (name, args) => { declared(name); return app.call(name, args); },
        query: (name, args) => { declared(name); return app.query(name, args); },
        emit: (name, data) => app.emit(id + '.' + name, data),
        active: (other) => !!mods[other],
        bonus: app.bonus,
        setBonus: (effects) => { bonuses[id] = effects; }, // reemplaza lo que este módulo aportaba
        blocked: app.blocked,
        allowed: app.allowed,
        addGate: (gate) => { gates.push(gate); },
        random: app.random,
        newId: () => core.nextId++,
        warn: (text) => TF.log.write('warn', id, text),
      };
    });
    app.order.forEach((id) => { const m = mods[id]; if (m.def.state) m.state = m.def.state(m); });
    app.order.forEach((id) => { const m = mods[id]; if (m.def.start) guard(id, 'start', () => m.def.start(m)); });
    return app;
  };
})();
