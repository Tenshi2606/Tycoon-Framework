// Weather: tiempo y estaciones. Solo avanza con el calendario en marcha.
//   weather: { weight, effects, indoors, likes, vfx, tint }   effects: valores de TF.stat. indoors: nadie se sienta fuera. likes: recetas que apetecen más.
//   vfx y tint son para la presentación. light: parte de la luz del cielo que deja pasar (Lighting).
//   seasons: { days, weather: { id: peso }, ground, supply }   supply: abundancia de cada producto (Market). En el orden del archivo. Sin estaciones se usa el "weight" de cada tiempo.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('weather', { weight: 'number?', effects: 'effects?', indoors: 'boolean?', likes: 'amounts:recipes?', vfx: 'ref:vfx?', tint: 'string?', tintOpacity: 'number?', light: 'number?' });
  TF.contentType('seasons', { days: 'number', weather: 'amounts:weather', ground: 'string?', supply: 'amounts:items?' }, 'none');
  const season = (m) => {
    const defs = m.data('seasons'), ids = Object.keys(defs);
    let day = (m.query('Clock.Day') - 1) % (ids.reduce((n, id) => n + defs[id].days, 0) || 1);
    return ids.find((id) => (day -= defs[id].days) < 0) || '';
  };
  const pick = (m) => {
    const defs = m.data('weather'), s = m.data('seasons')[season(m)], ids = Object.keys(defs), weight = (id) => (s ? s.weather[id] || 0 : defs[id].weight || 0);
    let n = m.random() * ids.reduce((sum, id) => sum + weight(id), 0);
    return ids.find((id) => (n -= weight(id)) < 0) || ids[0];
  };
  const duration = (m) => Math.round((m.cfg.hours[0] + m.random() * (m.cfg.hours[1] - m.cfg.hours[0])) * 60);
  const apply = (m) => m.setBonus((m.data('weather')[m.state.now] || {}).effects || {});
  TF.module({
    id: 'Weather',
    requires: ['Clock'],
    defaults: { hours: [2, 4] },
    state: () => ({ now: '', next: '', left: 0, minute: 0, season: '' }), // left: minutos de juego que quedan
    start(m) { Object.assign(m.state, { now: pick(m), next: pick(m), left: duration(m), minute: m.query('Clock.Minute'), season: season(m) }); apply(m); },
    restored(m) {
      const defs = m.data('weather');
      if (!defs[m.state.now]) m.state.now = pick(m);
      if (!defs[m.state.next]) m.state.next = pick(m);
      m.state.season = season(m);
      apply(m);
    },
    queries: {
      Now: (a, m) => m.state.now,
      Next: (a, m) => m.state.next,
      Left: (a, m) => m.state.left,
      Def: (a, m) => m.data('weather')[m.state.now],
      Season: (a, m) => m.state.season,
    },
    tick(m) {
      const minute = m.query('Clock.Minute'), passed = Math.max(0, minute - m.state.minute);
      m.state.minute = minute;
      if (season(m) !== m.state.season) { m.state.season = season(m); m.emit('SeasonChanged', { season: m.state.season }); }
      if (!m.query('Clock.Running') || (m.state.left -= passed) > 0) return;
      const before = m.state.now;
      Object.assign(m.state, { now: m.state.next, next: pick(m), left: duration(m) });
      apply(m);
      if (m.state.now !== before) m.emit('Changed', { weather: m.state.now });
    },
  });
})();
