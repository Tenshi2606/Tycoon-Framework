// Business: jornada del establecimiento. closed (se prepara, el calendario no corre) -> open -> closing (salen los últimos) -> settling (un tick para que cada módulo cobre lo suyo: DayEnding) -> closed
(function () {
  'use strict';
  const closing = (m) => { m.state.phase = 'closing'; m.call('Customers.SetOpen', { open: false }); m.emit('Closing'); };
  gdjs.TF.module({
    id: 'Business',
    requires: ['Clock', 'Building', 'Production', 'Customers', 'Economy'],
    optional: ['Menu'],
    defaults: { openMinute: 1080, closeMinute: 1440, dailyCost: 0 },
    state: () => ({ phase: 'closed' }),
    commands: {
      Open(a, m) {
        if (m.state.phase !== 'closed') return m.fail('ERR_WRONG_STATUS');
        if (!m.query('Building.Seats').length) return m.fail('ERR_NO_SEATS');
        if (!m.query('Production.Menu').length) return m.fail('ERR_NO_STATION');
        if (m.active('Menu') && !m.query('Menu.List').length) return m.fail('ERR_EMPTY_MENU');
        m.state.phase = 'open';
        m.call('Building.SetLocked', { locked: true });
        m.call('Clock.StartCalendar', { minute: m.cfg.openMinute });
        m.call('Customers.SetOpen', { open: true });
        m.emit('Opened', { day: m.query('Clock.Day') });
        return m.ok();
      },
      Close(a, m) {
        if (m.state.phase !== 'open') return m.fail('ERR_WRONG_STATUS');
        closing(m);
        return m.ok();
      },
    },
    queries: { Phase: (a, m) => m.state.phase },
    tick(m) {
      if (m.state.phase === 'open' && m.query('Clock.Minute') >= m.cfg.closeMinute) closing(m);
      if (m.state.phase === 'closing' && !m.query('Customers.Count')) { m.state.phase = 'settling'; m.emit('DayEnding'); return; }
      if (m.state.phase !== 'settling') return;
      m.state.phase = 'closed';
      m.call('Clock.StopCalendar');
      m.call('Building.SetLocked', { locked: false });
      // El gasto fijo nunca deja la caja en negativo: siempre se puede seguir jugando.
      m.call('Economy.Debit', { amount: Math.min(m.cfg.dailyCost, m.query('Economy.Cash')), reason: 'daily_cost' });
      m.emit('DayEnded', { day: m.query('Clock.Day') });
      m.call('Clock.NextDay');
    },
  });
})();
