// Menú principal y panel de opciones (el mismo que usa la pausa).
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t;

  // Opciones: idioma y volúmenes. Devuelve true al pulsar Volver.
  TF.drawOptions = function ({ ui, rt }, x, y) {
    const S = rt.settings, row = (i) => y + 64 + i * 56;
    ui.panel(x, y, 480, 356);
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
    return ui.button('back', x + 24, row(4), 432, 44, t('ui.back'), { sound: 'ui.back' });
  };

  const start = function (ctx, slot, setup) {
    const r = TF.startGame(slot, setup);
    if (r.ok) ctx.go('game'); else { ctx.s.error = r.code; ctx.s.view = 'main'; }
  };
  const views = {
    main(ctx) {
      const { scene, ui, s } = ctx, W = ui.width, x = W / 2 - 180;
      [['play', () => { s.view = 'slots'; s.error = ''; }], ['options', () => { s.view = 'options'; }], ['quit', () => gdjs.evtTools.runtimeScene.stopGame(scene)]]
        .forEach(([id, act], i) => { if (ui.button(id, x, 300 + i * 68, 360, 56, t('ui.' + id), { size: 20 })) act(); });
      if (s.error) ui.text(t('error.' + s.error), 0, 530, { width: W, align: 'center', color: TF.theme.bad });
    },
    options(ctx) { if (TF.drawOptions(ctx, ctx.ui.width / 2 - 240, 260)) ctx.s.view = 'main'; },
    // Un hueco vacío empieza un negocio; uno ocupado continúa o, tras confirmar, empieza otro.
    slots(ctx) {
      const { ui, s, rt } = ctx, n = s.infos.length, x = ui.width / 2 - (n * 260 - 20) / 2;
      s.infos.forEach((info, i) => {
        const left = x + i * 260, slot = i + 1;
        ui.panel(left, 260, 240, 270);
        ui.text(t('ui.slot', { n: slot }), left, 274, { size: 14, width: 240, align: 'center', color: TF.theme.dim });
        if (!info) {
          ui.text(t('ui.empty'), left, 350, { size: 18, width: 240, align: 'center' });
          if (ui.button('new' + slot, left + 16, 466, 208, 48, t('ui.new_game'), { color: TF.theme.good })) create(ctx, slot);
          return;
        }
        if (info.logo) ui.sprite('logo' + slot, info.logo, left + 96, 298, { scale: 3 });
        ui.text(info.name || t('game.title'), left + 8, 356, { size: 17, width: 224, align: 'center' });
        if (info.day) ui.text(t('ui.day', { day: info.day }) + '  ' + t('ui.money', { n: info.cash }), left, 382, { size: 14, width: 240, align: 'center', color: TF.theme.accent });
        if (s.confirm === slot) ui.text(t('ui.confirm_new'), left + 8, 402, { size: 11, width: 224, align: 'center', color: TF.theme.bad });
        else if (ui.button('go' + slot, left + 16, 412, 208, 48, t('ui.continue'), { color: TF.theme.good })) start(ctx, slot);
        if (ui.button('over' + slot, left + 16, 466, 208, 48, t(s.confirm === slot ? 'ui.yes' : 'ui.new_game'), { color: s.confirm === slot ? TF.theme.bad : undefined })) { if (s.confirm === slot) create(ctx, slot); else s.confirm = slot; }
      });
      if (ui.button('back', ui.width / 2 - 120, 556, 240, 48, t('ui.back'), { sound: 'ui.back' })) { if (s.confirm) s.confirm = 0; else s.view = 'main'; }
    },
    // La historia del perfil (profile.create.story), una página cada vez.
    story(ctx) {
      const { ui, s, rt } = ctx, list = rt.profile.create.story, page = list[s.page], x = ui.width / 2 - 320;
      ui.panel(x, 200, 640, 380);
      if (page.art) ui.sprite('story' + s.page, page.art, x + 256, 230, { scale: 4 });
      ui.text(t(page.text), x + 40, 390, { size: 18, width: 560, align: 'center' });
      if (ui.button('skip', x + 40, 510, 200, 48, t('ui.skip'))) s.view = 'create';
      if (ui.button('next', x + 400, 510, 200, 48, t('ui.next'), { color: TF.theme.good }) && ++s.page >= list.length) s.view = 'create';
    },
    // Creación del negocio: solo aparecen las opciones de los módulos activos.
    create(ctx) {
      const { ui, s, rt } = ctx, c = s.setup, data = rt.content, on = (id) => rt.profile.modules[id] && rt.profile.modules[id].enabled !== false;
      const cfg = (rt.profile.modules.Company || {}).config || {}, roles = on('Owner') ? Object.keys(data.roles) : [], owner = roles.length && data.roles[c.role].owner;
      const x = ui.width / 2 - 480, y = 40;
      ui.panel(x, y, 960, 640);
      ui.text(t('ui.create'), x, y + 18, { size: 26, width: 960, align: 'center', color: TF.theme.accent });
      const label = (text, lx, ly) => ui.text(text, lx, ly, { size: 14, color: TF.theme.dim });
      const cards = (list, field, top) => list.forEach((id, i) => {
        const h = 62, ly = top + i * (h + 6), chosen = c[field] === id;
        if (ui.button(field + id, x + 32, ly, 440, h, '', { color: chosen ? TF.theme.accent : TF.theme.panelLight })) c[field] = id;
        ui.text(t(id), x + 46, ly + 8, { size: 16, color: chosen ? TF.theme.dark : undefined });
        ui.text(t(id + '.text'), x + 46, ly + 30, { size: 12, width: 416, color: chosen ? TF.theme.dark : TF.theme.dim });
      });
      if (on('Company')) {
        label(t('ui.company_name'), x + 32, y + 66);
        c.name = ui.input('name', x + 32, y + 86, 440, 40, c.name, cfg.maxName);
      }
      if (roles.length > 1) { label(t('ui.role'), x + 32, y + 144); cards(roles, 'role', y + 164); }
      const levels = on('Company') ? Object.keys(data.difficulties) : [];
      if (levels.length > 1) { label(t('ui.difficulty'), x + 32, y + 324); cards(levels, 'difficulty', y + 344); }

      const right = x + 512;
      if (owner) {
        const looks = Object.keys(data.looks), at = looks.indexOf(c.look);
        label(t('ui.owner_name'), right, y + 66);
        c.owner = ui.input('owner', right, y + 86, 416, 40, c.owner, 16);
        label(t('ui.look'), right, y + 144);
        ui.box(right + 128, y + 164, 160, 150, TF.theme.panelLight);
        ui.sprite('look', c.look + '.walk', right + 144, y + 172, { scale: 4 });
        if (ui.button('look-', right + 64, y + 214, 48, 48, '<')) c.look = looks[(at + looks.length - 1) % looks.length];
        if (ui.button('look+', right + 304, y + 214, 48, 48, '>')) c.look = looks[(at + 1) % looks.length];
      }
      if (on('Company')) {
        label(t('ui.logo'), right, y + 336);
        (cfg.logos || []).forEach((id, i) => { if (ui.button(id, right + i * 70, y + 356, 62, 62, '', { icon: id, color: c.logo === id ? TF.theme.accent : TF.theme.panelLight })) c.logo = id; });
        label(t('ui.color'), right, y + 440);
        (cfg.colors || []).forEach((color, i) => {
          if (ui.button('color' + i, right + i * 70, y + 460, 62, 44, '', { color })) { c.color = color; TF.theme.accent = color; }
          if (c.color === color) ui.box(right + i * 70 + 24, y + 475, 14, 14, TF.theme.text);
        });
      }
      if (ui.button('back', x + 32, y + 572, 200, 50, t('ui.back'), { sound: 'ui.back' })) { s.view = 'slots'; TF.theme.accent = ACCENT; }
      if (ui.button('start', x + 688, y + 572, 240, 50, t('ui.start'), { size: 18, color: TF.theme.good, disabled: on('Company') && !c.name.trim() })) {
        start(ctx, s.slot, { role: c.role, owner: (c.owner || '').trim(), look: c.look, company: { name: c.name.trim(), logo: c.logo, color: c.color, difficulty: c.difficulty } });
      }
    },
  };
  const ACCENT = TF.theme.accent; // el color del negocio la sustituye durante la partida
  const create = function ({ s, rt }, slot) {
    const first = (type) => Object.keys(rt.content[type] || {})[0], cfg = (rt.profile.modules.Company || {}).config || {};
    Object.assign(s, { slot, confirm: 0, page: 0, view: ((rt.profile.create || {}).story || []).length ? 'story' : 'create' });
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
      ui.sprite('bg', rt.profile.menuBackground, 0, 0, { scale: 2 });
      if (s.view !== 'create') {
        ui.text(t('game.title'), 0, 90, { size: 64, width: W, align: 'center', color: TF.theme.accent });
        ui.text(t('game.subtitle'), 0, 168, { size: 18, width: W, align: 'center' });
        ui.text('Solarin Studios', 0, ui.height - 32, { size: 14, width: W - 16, align: 'right', color: TF.theme.text });
      }
      views[s.view](ctx);
    },
  });
})();
