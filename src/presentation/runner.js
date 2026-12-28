// Une GDevelop con el framework. Cada escena llama una vez por fotograma a la acción TycoonFramework::Run(perfil, pantalla).
// Primero lee los JSON del perfil; después dibuja TF.screens[pantalla].
(function () {
  'use strict';
  const TF = gdjs.TF;
  // screen: { enter(ctx), draw(ctx) }. ctx.s es el estado propio de la pantalla en esta escena.
  TF.screen = (id, def) => { TF.screens[id] = def; };

  let rt = null; // dura todo el juego: { status, profile, content, settings, app, slot }

  const loadJson = (game, name) => new Promise((resolve, reject) => {
    game.getJsonManager().loadJson(name, (error, data) => (error ? reject(new Error(name + ': ' + error.message)) : resolve(data)));
  });
  const load = async function (game, profileName) {
    const profile = await loadJson(game, profileName);
    const all = (names) => Promise.all(names.map((n) => loadJson(game, n)));
    const merged = TF.mergeContent(await all(profile.content));
    for (const language of Object.keys(profile.languages)) {
      (await all(profile.languages[language])).forEach((table) => TF.i18n.load(language, table));
    }
    (await all(profile.sounds)).forEach((s) => Object.assign(TF.audio.sounds, s));
    const errors = merged.errors.concat(TF.validateContent(merged.content));
    if (errors.length) throw new Error(errors.join('\n'));
    rt.profile = profile;
    rt.content = merged.content;
    rt.settings = Object.assign({ language: profile.language, sound: 80, music: 50, effects: 100, lights: true, cinematics: true, size: 'auto' }, TF.storage.settings(profile.id));
    TF.i18n.base = profile.language;
    TF.applySettings();
    rt.status = 'ready';
  };

  TF.applySettings = function () {
    if (!TF.i18n.set(rt.settings.language)) TF.i18n.set(rt.profile.language);
    TF.audio.soundVolume = rt.settings.sound;
    TF.audio.musicVolume = rt.settings.music;
  };
  TF.saveSettings = () => { TF.applySettings(); TF.storage.saveSettings(rt.profile.id, rt.settings); };
  // Partida del hueco slot: nueva con lo elegido en setup o, sin setup, la guardada. Devuelve { ok, code }.
  TF.startGame = function (slot, setup) {
    const app = TF.createApp(rt.profile, rt.content, undefined, setup);
    if (app.errors.length) return { ok: false, code: 'ERR_BOOT' };
    const r = setup ? { ok: true, code: 'OK' } : TF.storage.loadGame(app, slot);
    if (r.ok) { rt.app = app; rt.slot = slot; }
    return r;
  };
  // Al salir de la aplicación (en el móvil puede no volver) se guarda la partida.
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden && rt && rt.app && rt.screen === 'game') TF.saveGame(rt); });
  TF.saveGame = function (r) {
    const app = r.app, info = app.isActive('Company') ? app.query('Company.Info') : { name: '', logo: '' };
    return TF.storage.saveGame(app, r.slot, { name: info.name, logo: info.logo, day: app.query('Clock.Day'), cash: Math.round(app.query('Economy.Cash')) });
  };
  TF.currentApp = () => (rt && rt.app) || null;

  TF.run = function (scene, profileName, screenId) {
    if (!rt) {
      rt = { status: 'loading', app: null };
      load(scene.getGame(), profileName).catch((e) => { rt.status = 'error'; rt.error = e.message; TF.log.write('error', 'Boot', e.message); });
    }
    let ctx = scene.tfContext;
    if (!ctx) {
      ctx = scene.tfContext = {
        scene, rt, ui: TF.createUI(scene), s: {}, dt: 0, entered: false,
        // Cambia de pantalla: el nombre de cada escena está en profile.scenes
        go: (id) => gdjs.evtTools.runtimeScene.replaceScene(scene, rt.profile.scenes[id], true),
      };
    }
    const ui = ctx.ui;
    ctx.dt = Math.min(0.1, scene.getElapsedTime() / 1000);
    ui.begin(ctx.dt, rt.settings && rt.settings.size);
    if (rt.status === 'error') {
      ui.text('Tycoon Framework: error de datos', 40, 40, { size: 24, color: TF.theme.bad });
      ui.text(rt.error, 40, 90, { width: ui.width - 80 });
    } else if (rt.status === 'ready') {
      if (!ctx.entered) { ctx.entered = true; TF.screens[screenId].enter(ctx); }
      if (ui.portrait) {
        // El juego espera hasta que se gire.
        if (ctx.s.light) ctx.s.light.visible = false;
        ui.box(0, 0, ui.width, ui.height, TF.theme.dark);
        ui.text(TF.t('ui.rotate_phone'), 40, ui.height / 2 - 40, { size: 40, width: ui.width - 80, align: 'center', color: TF.theme.accent });
      } else TF.screens[screenId].draw(ctx);
      rt.screen = screenId;
      if (ui.key(114)) rt.debug = !rt.debug; // F3
      if (rt.debug) drawDebug(ctx);
    }
    ui.end();
  };

  const drawDebug = function ({ ui, rt: r }) {
    const lines = ['Tycoon Framework ' + TF.version + ' · ' + r.profile.id + ' · errores ' + TF.log.errors + ' · avisos ' + TF.log.warnings];
    if (r.app) lines.push('Módulos: ' + r.app.order.join(' > '));
    TF.log.entries.slice(-12).forEach((e) => lines.push(e.level.toUpperCase() + ' ' + e.source + ': ' + e.text.split('\n')[0]));
    ui.box(8, 56, 900, 24 + lines.length * 34, TF.theme.dark, 235);
    lines.forEach((l, i) => ui.text(l, 20, 68 + i * 34, { size: 13, width: 876 }));
  };
})();
