// Tareas que sabe hacer el personal. El contrato está explicado en employees.js.
(function () {
  'use strict';
  const TF = gdjs.TF;
  const order = (m, job) => m.query('Orders.Get', job.ref);

  // Preparar: va a una estación libre y se queda hasta que termina.
  TF.task('prepare', {
    next: 'serve',
    needs: ['Orders', 'Production', 'Building'],
    find(m) {
      const out = [];
      m.query('Orders.List').filter((o) => o.status === 'pending' && m.query('Production.CanStart', o.recipe) === 'OK').forEach((o) => {
        m.query('Production.FreeStations', o.recipe).forEach((s) => out.push({ ref: o.id, spot: s.id, at: [s.x, s.y], goals: m.query('Building.Cells', s.id) }));
      });
      return out;
    },
    valid: (m, job) => { const o = order(m, job); return !!o && o.status === (job.stage ? 'preparing' : 'pending'); },
    arrive(m, job) {
      if (job.stage) return 'stay';
      if (!m.call('Orders.Prepare', { id: job.ref, station: job.spot }).ok) return null;
      job.stage = 1;
      return 'stay';
    },
  });

  // Servir: recoge en la estación y lo lleva al cliente.
  TF.task('serve', {
    needs: ['Orders', 'Production', 'Building', 'Customers'],
    find(m) {
      return m.query('Orders.List').filter((o) => o.status === 'ready').map((o) => {
        const seat = m.query('Customers.Seat', o.client), job = m.query('Production.Jobs').find((j) => j.ref === o.id);
        return seat && job && { ref: o.id, at: [seat.x, seat.y], goals: m.query('Building.Cells', job.station) };
      }).filter(Boolean);
    },
    valid: (m, job) => { const o = order(m, job); return !!o && o.status === (job.stage ? 'carried' : 'ready'); },
    arrive(m, job) {
      const o = order(m, job);
      if (job.stage) { m.call('Orders.Serve', { id: job.ref }); return null; }
      m.call('Orders.PickUp', { id: job.ref });
      job.carry = o.recipe;
      const seat = m.query('Customers.Seat', o.client);
      return { goals: [[seat.x, seat.y]] };
    },
    cancel(m, job) { const o = order(m, job); if (job.stage && o) m.call('Orders.Serve', { id: job.ref }); },
  });

  // Reponer: lleva las cajas de la puerta al almacén más cercano; si no hay ninguno, las guarda allí mismo.
  TF.task('restock', {
    needs: ['Suppliers', 'Building', 'World'],
    find: (m) => m.query('Suppliers.Boxes').filter((b) => !b.left && !b.carried).map((b) => ({ ref: b.id, at: m.query('World.Door'), goals: [m.query('World.Door')], exact: true })),
    valid: (m, job) => { const b = m.query('Suppliers.Boxes').find((q) => q.id === job.ref); return !!b && b.carried === job.stage > 0; },
    arrive(m, job) {
      const cells = [].concat(...m.query('Building.Storages').map((o) => m.query('Building.Cells', o.id)));
      if (job.stage || !cells.length) { m.call('Suppliers.Store', { id: job.ref }); return null; }
      m.call('Suppliers.PickUp', { id: job.ref });
      job.carry = 'icon.box';
      return { goals: cells };
    },
    cancel(m, job) { if (job.stage) m.call('Suppliers.Store', { id: job.ref }); },
  });

  // Descansar en un mueble con "rest" hasta recuperarse. Todos saben hacerlo: no hace falta ponerlo en sus tareas.
  TF.task('rest', {
    needs: ['Building'],
    find: (m) => m.query('Building.With', 'rest').map((o) => ({ ref: o.id, spot: o.id, at: [o.x, o.y], goals: m.query('Building.Cells', o.id) })),
    valid: (m, job) => !!m.query('Building.Get', job.ref),
    arrive(m, job, e) {
      job.stage = 1;
      e.energy = Math.min(100, e.energy + m.data('placeables')[m.query('Building.Get', job.ref).def].rest / m.query('Clock.TicksPerSecond'));
      return e.energy < m.cfg.rested ? 'stay' : null;
    },
  });

  // Limpiar los asientos sucios.
  TF.task('clean', {
    needs: ['Cleaning'],
    find: (m) => m.query('Cleaning.Dirty').map((d) => ({ ref: d.x + ',' + d.y, at: [d.x, d.y], goals: [[d.x, d.y]] })),
    valid: (m, job) => m.query('Cleaning.IsDirty', job.ref.split(',').map(Number)),
    arrive(m, job) { const [x, y] = job.ref.split(',').map(Number); m.call('Cleaning.Clean', { x, y }); return null; },
  });
})();
