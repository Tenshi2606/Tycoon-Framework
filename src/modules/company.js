// Company: identidad del negocio. Nombre, logo, color, dificultad y estilos de suelo y pared.
//   styles: { kind: 'floor' | 'wall', asset, color, trim, price, effects }. trim: color de los muros laterales (por defecto, color). El suelo usa los dibujos "<asset>_a" y "<asset>_b".
//   difficulties: { effects, cash }.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.contentType('styles', { kind: 'string', asset: 'string', color: 'string?', trim: 'string?', price: 'number', effects: 'effects?' }, 'none');
  TF.contentType('difficulties', { effects: 'effects?', cash: 'number?' }, 'none');
  const first = (m, kind) => Object.keys(m.data('styles')).find((id) => m.data('styles')[id].kind === kind);
  const apply = (m) => {
    const total = {};
    [m.data('difficulties')[m.state.difficulty], ...Object.values(m.state.styles).map((id) => m.data('styles')[id])].forEach((def) => {
      const e = (def && def.effects) || {};
      Object.keys(e).forEach((s) => { total[s] = (total[s] || 0) + e[s]; });
    });
    m.setBonus(total);
  };
  const canStyle = (m, id) => {
    const def = m.data('styles')[id];
    if (!def) return 'ERR_UNKNOWN_DEF';
    if (m.state.owned.indexOf(id) >= 0) return 'OK';
    return m.blocked(def) || (def.price > m.query('Economy.Cash') ? 'ERR_INSUFFICIENT_FUNDS' : 'OK');
  };
  TF.module({
    id: 'Company',
    requires: ['Economy'],
    defaults: { name: '', maxName: 24, logos: [], colors: [] }, // logos: ids de dibujo; colors: 'r;g;b'
    state(m) {
      const s = m.setup.company || {}, styles = {};
      ['floor', 'wall'].forEach((kind) => { if (first(m, kind)) styles[kind] = first(m, kind); });
      return {
        name: (s.name || m.cfg.name).slice(0, m.cfg.maxName), logo: s.logo || m.cfg.logos[0] || '', color: s.color || m.cfg.colors[0] || '',
        difficulty: m.data('difficulties')[s.difficulty] ? s.difficulty : Object.keys(m.data('difficulties'))[0] || '', styles, owned: Object.values(styles),
      };
    },
    start(m) {
      apply(m);
      const d = m.data('difficulties')[m.state.difficulty];
      if (d && d.cash) m.call('Economy.Credit', { amount: d.cash, reason: 'investment' });
    },
    restored(m) {
      m.state.owned = m.state.owned.filter((id) => m.data('styles')[id]);
      Object.keys(m.state.styles).forEach((kind) => { if (!m.data('styles')[m.state.styles[kind]]) m.state.styles[kind] = first(m, kind); });
      apply(m);
    },
    commands: {
      SetIdentity({ name, logo, color }, m) {
        if (name !== undefined && !name.trim()) return m.fail('ERR_INVALID_ARGUMENT');
        if (name) m.state.name = name.trim().slice(0, m.cfg.maxName);
        if (logo) m.state.logo = logo;
        if (color) m.state.color = color;
        return m.ok();
      },
      // Compra el estilo si hace falta y lo pone. Los que ya se tienen se cambian gratis.
      SetStyle({ id }, m) {
        const code = canStyle(m, id), def = m.data('styles')[id];
        if (code !== 'OK') return m.fail(code);
        if (m.state.owned.indexOf(id) < 0) { m.call('Economy.Debit', { amount: def.price, reason: 'styles' }); m.state.owned.push(id); }
        m.state.styles[def.kind] = id;
        apply(m);
        return m.ok();
      },
    },
    queries: { Info: (a, m) => m.state, CanStyle: (id, m) => canStyle(m, id) },
  });
})();
