// Lighting: cuánta luz hay en cada celda. La del cielo cambia con la hora y el tiempo; los muebles con "light" alumbran alrededor.
//   placeables.light: radio en celdas. lightColor: 'r;g;b'. weather.light: parte de la luz del cielo que pasa (niebla, tormenta).
// Aquí está la regla (un asiento bien iluminado gusta más); lo que se ve lo dibuja presentation/lights.js con estos mismos datos.
(function () {
  'use strict';
  const TF = gdjs.TF;
  const mix = (a, b, k) => a + (b - a) * k;
  const rgb = (text) => text.split(';').map(Number);
  const sky = (m) => {
    const day = m.cfg.day, minute = m.query('Clock.Minute') % 1440;
    if (!day.length) return { level: 1, color: [255, 255, 255] };
    let i = day.findIndex((p) => p[0] > minute);
    if (i < 0) i = day.length;
    const a = day[Math.max(0, i - 1)], b = day[Math.min(day.length - 1, i)], k = b[0] === a[0] ? 0 : (minute - a[0]) / (b[0] - a[0]), ca = rgb(a[2]), cb = rgb(b[2]);
    const w = m.active('Weather') ? m.query('Weather.Def') : null, pass = w && w.light !== undefined ? w.light : 1;
    return { level: mix(a[1], b[1], k) * pass, color: ca.map((v, n) => Math.round(mix(v, cb[n], k))) };
  };
  const sources = (m) => (m.active('Building') ? m.query('Building.With', 'light') : []).map((o) => {
    const d = m.data('placeables')[o.def];
    return { id: o.id, x: o.x + d.size[0] / 2, y: o.y + d.size[1] / 2, radius: d.light, color: d.lightColor || '255;214;150' };
  });
  const outdoor = (m, at) => m.active('Expansion') && m.query('Expansion.Outdoor', at);
  const base = (m, open) => { const s = sky(m).level; return open ? s : Math.min(1, m.cfg.indoor + s * m.cfg.windows); };
  TF.module({
    id: 'Lighting',
    requires: ['Clock'],
    optional: ['Weather', 'Building', 'Expansion'],
    // day: [[minuto, luz de 0 a 1, 'r;g;b'], ...]. indoor: luz propia del local. windows: parte de la del cielo que entra.
    // comfort: luz con la que nadie se queja. weight: puntos de satisfacción que da o quita la luz.
    defaults: { day: [], indoor: 0.4, windows: 0.4, comfort: 0.55, weight: 20 },
    queries: {
      Sky: (a, m) => sky(m),
      Base: (open, m) => base(m, open), // luz sin lámparas, dentro o al aire libre
      Sources: (a, m) => sources(m),
      At: ([x, y], m) => Math.min(1, sources(m).reduce((n, s) => n + Math.max(0, 1 - Math.hypot(s.x - x - 0.5, s.y - y - 0.5) / s.radius) * 0.6, base(m, outdoor(m, [x, y])))),
      // Puntos de satisfacción por la luz de esa celda
      Comfort: (at, m) => Math.round((m.app.query('Lighting.At', at) - m.cfg.comfort) * m.cfg.weight),
    },
  });
})();
