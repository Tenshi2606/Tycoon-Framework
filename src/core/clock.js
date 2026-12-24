// Clock: ticks, velocidad y calendario. El calendario solo avanza cuando alguien lo pone en marcha.
(function () {
  'use strict';
  gdjs.TF.module({
    id: 'Clock',
    defaults: { ticksPerSecond: 10, minutesPerTick: 0.25, speeds: [0, 1, 2, 4], startMinute: 0 },
    state: (m) => ({ day: 1, minute: m.cfg.startMinute, speed: 1, calendar: false }),
    commands: {
      SetSpeed({ speed }, m) {
        if (m.cfg.speeds.indexOf(speed) < 0) return m.fail('ERR_INVALID_ARGUMENT');
        m.state.speed = speed;
        return m.ok();
      },
      StartCalendar({ minute }, m) { m.state.minute = minute; m.state.calendar = true; return m.ok(); },
      StopCalendar(a, m) { m.state.calendar = false; return m.ok(); },
      NextDay(a, m) { m.state.day++; m.state.minute = m.cfg.startMinute; return m.ok(m.state.day); },
    },
    queries: {
      Speed: (a, m) => m.state.speed,
      Speeds: (a, m) => m.cfg.speeds,
      TicksPerSecond: (a, m) => m.cfg.ticksPerSecond,
      Day: (a, m) => m.state.day,
      Minute: (a, m) => m.state.minute,
      Running: (a, m) => m.state.calendar,
      Ticks: (seconds, m) => Math.max(1, Math.round(seconds * m.cfg.ticksPerSecond)),
    },
    tick(m) { if (m.state.calendar) m.state.minute += m.cfg.minutesPerTick; },
  });
})();
