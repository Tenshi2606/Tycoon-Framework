// Cinematics: qué cinemáticas hay que enseñar y cuáles se han visto. Una nueva es una entrada en "cinematics".
//   on: "start" (al empezar una partida) o un evento; match filtra por sus datos. Sin on, solo se ve si alguien la pide (Cinematics.Play o el menú).
//   repeat: se ve cada vez; si no, una sola vez por partida. steps: los pasos; su contrato está en presentation/movie.js, que es quien la dibuja.
// No cambia las reglas: quitar este módulo solo quita las cinemáticas.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('cinematics', { on: 'string?', match: 'object?', repeat: 'boolean?', steps: 'steps' }, 'none');
  const add = (m, id, data) => {
    if (m.state.queue.some((q) => q.id === id)) return;
    m.state.queue.push({ id, data: data || {} });
    if (m.state.seen.indexOf(id) < 0) m.state.seen.push(id);
  };
  const find = (m, type, data) => {
    const defs = m.data('cinematics');
    Object.keys(defs).forEach((id) => {
      const d = defs[id], match = d.match || {};
      if (d.on === type && (d.repeat || m.state.seen.indexOf(id) < 0) && m.allowed(d) && Object.keys(match).every((k) => data[k] === match[k])) add(m, id, data);
    });
  };
  TF.module({
    id: 'Cinematics',
    state: () => ({ queue: [], seen: [] }), // queue: { id, data }   data = datos del evento
    start: (m) => find(m, 'start', {}),
    restored(m) { m.state.queue = m.state.queue.filter((q) => m.data('cinematics')[q.id]); },
    on: { '*'(data, m, type) { find(m, type, data); } },
    commands: {
      Play({ id, data }, m) {
        if (!m.data('cinematics')[id]) return m.fail('ERR_UNKNOWN_DEF');
        add(m, id, data);
        return m.ok();
      },
      // La que se estaba enseñando ha terminado o se ha saltado.
      Finish(a, m) {
        const q = m.state.queue.shift();
        if (!q) return m.fail('ERR_WRONG_STATUS');
        m.emit('Finished', { id: q.id });
        return m.ok();
      },
    },
    queries: { Pending: (a, m) => m.state.queue[0] || null, Seen: (a, m) => m.state.seen },
  });
})();
