// Menú principal y panel de opciones (el mismo que usa la pausa).
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t;

  // Opciones: idioma y volúmenes. Devuelve true al pulsar Volver.
  TF.drawOptions = function ({ ui, rt }) {
    const S = rt.settings, step = ui.compact ? 50 : 56, h = 76 + step * 7, x = ui.width / 2 - 240, y = Math.max(4, (ui.height - h) / 2 + (ui.compact ? 0 : 60)), row = (i) => y + 64 + i * step;
    ui.panel(x, y, 480, h);
    ui.text(t('ui.options'), x, y + 18, { size: 24, width: 480, align: 'center', color: TF.theme.accent });
    ui.text(t('ui.language'), x + 24, row(0) + 12);
    if (ui.button('language', x + 220, row(0), 236, 44, t('language.name'))) {
      const list = TF.i18n.languages();
      S.language = list[(list.indexOf(S.language) + 1) % list.length];
      TF.saveSettings();
    }
    ['sound', 'music', 'effects'].forEach((k, i) => {
      ui.text(t('ui.' + k), x + 24, row(i + 1) + 12);
      if (ui.button(k + '-', x + 220, row(i + 1), 44, 44, '-')) { S[k] = Math.max(0, S[k] - 10); TF.saveSettings(); }
      ui.text(S[k], x + 268, row(i + 1) + 12, { width: 140, align: 'center' });
      if (ui.button(k + '+', x + 412, row(i + 1), 44, 44, '+')) { S[k] = Math.min(100, S[k] + 10); TF.saveSettings(); }
    });
    ui.text(t('ui.lights'), x + 24, row(4) + 12);
    if (ui.button('lights', x + 220, row(4), 236, 44, t(S.lights ? 'ui.on' : 'ui.off'), { color: S.lights ? TF.theme.good : undefined })) { S.lights = !S.lights; TF.saveSettings(); }
    ui.text(t('ui.size'), x + 24, row(5) + 12);
    const sizes = ['auto', 'normal', 'large'];
    if (ui.button('size', x + 220, row(5), 236, 44, t('ui.size.' + S.size))) { S.size = sizes[(sizes.indexOf(S.size) + 1) % 3]; TF.saveSettings(); }
    return ui.button('back', x + 24, row(6), 432, 44, t('ui.back'), { sound: 'ui.back' });
  };

  const start = function (ctx, slot, setup) {
    const r = TF.startGame(slot, setup);
    if (r.ok) ctx.go('game'); else { ctx.s.error = r.code; ctx.s.view = 'main'; }
  };
  const views = {
    main(ctx) {
      const { scene, ui, s } = ctx, W = ui.width, x = W / 2 - 180;
      [['play', () => { s.view = 'slots'; s.error = ''; }], ['options', () => { s.view = 'options'; }], ['quit', () => gdjs.evtTools.runtimeScene.stopGame(scene)]]
        .forEach(([id, act], i) => { if (ui.button(id, x, (ui.compact ? 140 : 300) + i * 68, 360, 56, t('ui.' + id), { size: 20 })) act(); });
      if (s.error) ui.text(t('error.' + s.error), 0, ui.compact ? 350 : 530, { width: W, align: 'center', color: TF.theme.bad });
    },
    options(ctx) { if (TF.drawOptions(ctx)) ctx.s.view = 'main'; },
    // Un hueco vacío empieza un negocio; uno ocupado continúa o, tras confirmar, empieza otro.
    slots(ctx) {
      const { ui, s, rt } = ctx, n = s.infos.length, x = ui.width / 2 - (n * 260 - 20) / 2, up = ui.compact ? 148 : 0; // en pantallas bajas todo sube
      s.infos.forEach((info, i) => {
        const left = x + i * 260, slot = i + 1;
        ui.panel(left, 260 - up, 240, 270);
        ui.text(t('ui.slot', { n: slot }), left, 274 - up, { size: 14, width: 240, align: 'center', color: TF.theme.dim });
        if (!info) {
          ui.text(t('ui.empty'), left, 350 - up, { size: 18, width: 240, align: 'center' });
          if (ui.button('new' + slot, left + 16, 466 - up, 208, 48, t('ui.new_game'), { color: TF.theme.good })) create(ctx, slot);
          return;
        }
        if (info.logo) ui.sprite('logo' + slot, info.logo, left + 96, 298 - up, { scale: 3 });
        ui.text(info.name || t('game.title'), left + 8, 356 - up, { size: 17, width: 224, align: 'center' });
        if (info.day) ui.text(t('ui.day', { day: info.day }) + '  ' + t('ui.money', { n: info.cash }), left, 382 - up, { size: 14, width: 240, align: 'center', color: TF.theme.accent });
        if (s.confirm === slot) ui.text(t('ui.confirm_new'), left + 8, 402 - up, { size: 11, width: 224, align: 'center', color: TF.theme.bad });
        else if (ui.button('go' + slot, left + 16, 412 - up, 208, 48, t('ui.continue'), { color: TF.theme.good })) start(ctx, slot);
        if (ui.button('over' + slot, left + 16, 466 - up, 208, 48, t(s.confirm === slot ? 'ui.yes' : 'ui.new_game'), { color: s.confirm === slot ? TF.theme.bad : undefined })) { if (s.confirm === slot) create(ctx, slot); else s.confirm = slot; }
      });
      if (ui.button('back', ui.width / 2 - 120, 556 - up - (up ? 20 : 0), 240, 44, t('ui.back'), { sound: 'ui.back' })) { if (s.confirm) s.confirm = 0; else s.view = 'main'; }
    },
    // La historia del perfil (profile.create.story), una página cada vez.
    story(ctx) {
      const { ui, s, rt } = ctx, list = rt.profile.create.story, page = list[s.page], x = ui.width / 2 - 320, up = ui.compact ? 170 : 0;
      ui.panel(x, 200 - up, 640, 380);
      if (page.art) ui.sprite('story' + s.page, page.art, x + 256, 230 - up, { scale: 4 });
      ui.text(t(page.text), x + 40, 390 - up, { size: 18, width: 560, align: 'center' });
      if (ui.button('skip', x + 40, 510 - up, 200, 48, t('ui.skip'))) s.view = 'create';
      if (ui.button('next', x + 400, 510 - up, 200, 48, t('ui.next'), { color: TF.theme.good }) && ++s.page >= list.length) s.view = 'create';
    },
    // Creación del negocio: solo aparecen las opciones de los módulos activos.
    create(ctx) {
      const { ui, s, rt } = ctx, c = s.setup, data = rt.content, on = (id) => rt.profile.modules[id] && rt.profile.modules[id].enabled !== false;
      const cfg = (rt.profile.modules.Company || {}).config || {}, roles = on('Owner') ? Object.keys(data.roles) : [], owner = roles.length && data.roles[c.role].owner;
      const levels = on('Company') ? Object.keys(data.difficulties) : [], choices = roles.length > 1 || levels.length > 1;
      const steps = ui.compact && choices ? 2 : 1, step = Math.min(s.step || 0, steps - 1), first = steps === 1 || step === 0, second = steps === 1 || step === 1;
      const w = ui.compact ? 780 : 960, h = ui.compact ? 428 : 640, x = ui.width / 2 - w / 2, y = Math.max(6, (ui.height - h) / 2), col = w / 2 - 40, left = x + 24, right = x + w / 2 + 16;
      ui.panel(x, y, w, h);
      ui.text(t('ui.create') + (steps > 1 ? ' ' + (step + 1) + '/2' : ''), x, y + (ui.compact ? 10 : 18), { size: ui.compact ? 20 : 26, width: w, align: 'center', color: TF.theme.accent });
      const label = (text, lx, ly) => ui.text(text, lx, ly, { size: 14, color: TF.theme.dim });
      const cards = (list, field, lx, top) => list.forEach((id, i) => {
        const ly = top + i * 68, chosen = c[field] === id;
        if (ui.button(field + id, lx, ly, col, 62, '', { color: chosen ? TF.theme.accent : TF.theme.panelLight })) c[field] = id;
        ui.text(t(id), lx + 14, ly + 8, { size: 16, color: chosen ? TF.theme.dark : undefined });
        ui.text(t(id + '.text'), lx + 14, ly + 28, { size: 12, width: col - 24, color: chosen ? TF.theme.dark : TF.theme.dim });
      });
      if (first) {
        if (roles.length > 1) { const top = y + (steps > 1 ? 50 : 144); label(t('ui.role'), left, top); cards(roles, 'role', left, top + 20); }
        if (levels.length > 1) { const top = y + (steps > 1 ? 50 : 324), lx = steps > 1 ? right : left; label(t('ui.difficulty'), lx, top); cards(levels, 'difficulty', lx, top + 20); }
      }
      if (second) {
        const top = y + (steps > 1 ? 46 : 66);
        if (on('Company')) {
          label(t('ui.company_name'), left, top);
          c.name = ui.input('name', left, top + 20, col, 40, c.name, cfg.maxName);
          const lx = right, ly = steps > 1 ? top : y + 336, size = Math.min(62, Math.floor(col / Math.max(1, (cfg.logos || []).length)) - 6);
          label(t('ui.logo'), lx, ly);
          (cfg.logos || []).forEach((id, i) => { if (ui.button(id, lx + i * (size + 6), ly + 20, size, size, '', { icon: id, color: c.logo === id ? TF.theme.accent : TF.theme.panelLight })) c.logo = id; });
          label(t('ui.color'), lx, ly + 100);
          (cfg.colors || []).forEach((color, i) => {
            if (ui.button('color' + i, lx + i * (size + 6), ly + 120, size, 44, '', { color })) { c.color = color; TF.theme.accent = color; }
            if (c.color === color) ui.box(lx + i * (size + 6) + size / 2 - 7, ly + 135, 14, 14, TF.theme.text);
          });
        }
        if (owner) {
          const looks = Object.keys(data.looks), at = looks.indexOf(c.look), lx = steps > 1 ? left : right, ly = top + (steps > 1 ? 72 : 0), k = steps > 1 ? 3 : 4, mid = lx + col / 2;
          label(t('ui.owner_name'), lx, ly);
          c.owner = ui.input('owner', lx, ly + 20, col, 40, c.owner, 16);
          label(t('ui.look'), lx, ly + 72);
          ui.box(mid - 20 * k, ly + 92, 40 * k, 36 * k, TF.theme.panelLight);
          ui.sprite('look', c.look + '.walk', mid - 16 * k, ly + 92 + k, { scale: k });
          if (ui.button('look-', mid - 20 * k - 64, ly + 80 + 18 * k, 48, 48, '<')) c.look = looks[(at + looks.length - 1) % looks.length];
          if (ui.button('look+', mid + 20 * k + 16, ly + 80 + 18 * k, 48, 48, '>')) c.look = looks[(at + 1) % looks.length];
        }
      }
      const foot = y + h - (ui.compact ? 56 : 68);
      if (ui.button('back', left, foot, 200, 48, t('ui.back'), { sound: 'ui.back' })) { if (step) s.step = 0; else { s.view = 'slots'; TF.theme.accent = ACCENT; } }
      if (step < steps - 1) { if (ui.button('more', x + w - 264, foot, 240, 48, t('ui.next'), { size: 18, color: TF.theme.good })) s.step = 1; return; }
      if (ui.button('start', x + w - 264, foot, 240, 48, t('ui.start'), { size: 18, color: TF.theme.good, disabled: on('Company') && !c.name.trim() })) {
        start(ctx, s.slot, { role: c.role, owner: (c.owner || '').trim(), look: c.look, company: { name: c.name.trim(), logo: c.logo, color: c.color, difficulty: c.difficulty } });
      }
    },
  };
  const ACCENT = TF.theme.accent; // el color del negocio la sustituye durante la partida
  const create = function ({ s, rt }, slot) {
    const first = (type) => Object.keys(rt.content[type] || {})[0], cfg = (rt.profile.modules.Company || {}).config || {};
    Object.assign(s, { slot, confirm: 0, page: 0, step: 0, view: ((rt.profile.create || {}).story || []).length ? 'story' : 'create' });
    s.setup = { name: t('ui.default_name'), owner: '', role: first('roles'), look: first('looks'), logo: (cfg.logos || [])[0], color: (cfg.colors || [])[0], difficulty: first('difficulties') };
  };

  TF.screen('menu', {
    enter({ rt, s }) {
      rt.app = null;
      TF.theme.accent = ACCENT;
      s.view = 'main';
      s.infos = [];
      for (let i = 1; i <= ((rt.profile.create || {}).slots || 1); i++) s.infos.push(TF.storage.info(rt.profile.id, i));
    },
    draw(ctx) {
      const { scene, ui, rt, s } = ctx, W = ui.width;
      TF.audio.music(scene, rt.profile.music.menu);
      const fill = Math.max(W / 640, ui.height / 360); // el fondo mide 640x360 y cubre toda la pantalla
      ui.sprite('bg', rt.profile.menuBackground, Math.round((W - 640 * fill) / 2), Math.round((ui.height - 360 * fill) / 2), { scale: fill });
      if (s.view !== 'create' && !(ui.compact && (s.view === 'story' || s.view === 'options'))) {
        ui.text(t('game.title'), 0, ui.compact ? 22 : 90, { size: ui.compact ? 46 : 64, width: W, align: 'center', color: TF.theme.accent });
        ui.text(t('game.subtitle'), 0, ui.compact ? 78 : 168, { size: ui.compact ? 14 : 18, width: W, align: 'center' });
        ui.text('Solarin Studios', 0, ui.height - 32, { size: 14, width: W - 16, align: 'right', color: TF.theme.text });
      }
      views[s.view](ctx);
    },
  });
})();
