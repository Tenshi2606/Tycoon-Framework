// Menú principal y panel de opciones (el mismo que usa la pausa).
(function () {
  'use strict';
  const TF = gdjs.TF, t = TF.t;

  // Opciones: idioma y volúmenes. Devuelve true al pulsar Volver.
  TF.drawOptions = function ({ ui, rt }, x, y) {
    const S = rt.settings, row = (i) => y + 64 + i * 56;
    ui.panel(x, y, 480, 300);
    ui.text(t('ui.options'), x, y + 18, { size: 24, width: 480, align: 'center', color: TF.theme.accent });
    ui.text(t('ui.language'), x + 24, row(0) + 12);
    if (ui.button('language', x + 220, row(0), 236, 44, t('language.name'))) {
      const list = TF.i18n.languages();
      S.language = list[(list.indexOf(S.language) + 1) % list.length];
      TF.saveSettings();
    }
    ['sound', 'music'].forEach((k, i) => {
      ui.text(t('ui.' + k), x + 24, row(i + 1) + 12);
      if (ui.button(k + '-', x + 220, row(i + 1), 44, 44, '-')) { S[k] = Math.max(0, S[k] - 10); TF.saveSettings(); }
      ui.text(S[k], x + 268, row(i + 1) + 12, { width: 140, align: 'center' });
      if (ui.button(k + '+', x + 412, row(i + 1), 44, 44, '+')) { S[k] = Math.min(100, S[k] + 10); TF.saveSettings(); }
    });
    return ui.button('back', x + 24, row(3), 432, 44, t('ui.back'), { sound: 'ui.back' });
  };

  TF.screen('menu', {
    enter({ rt, s }) {
      rt.app = null;
      s.view = 'main';
      s.hasSave = TF.storage.hasGame(rt.profile.id);
    },
    draw(ctx) {
      const { scene, ui, rt, s } = ctx, W = ui.width, x = W / 2 - 180;
      TF.audio.music(scene, rt.profile.music.menu);
      ui.sprite('bg', rt.profile.menuBackground, 0, 0, { scale: 2 });
      if (s.view === 'options') { if (TF.drawOptions(ctx, W / 2 - 240, 300)) s.view = 'main'; return; }
      ui.text(t('game.title'), 0, 90, { size: 64, width: W, align: 'center', color: TF.theme.accent });
      ui.text(t('game.subtitle'), 0, 168, { size: 18, width: W, align: 'center' });
      if (s.view === 'confirm') {
        ui.panel(x - 40, 320, 440, 180);
        ui.text(t('ui.confirm_new'), x - 20, 344, { width: 400, align: 'center' });
        if (ui.button('no', x - 16, 430, 190, 48, t('ui.no'), { sound: 'ui.back' })) s.view = 'main';
        if (ui.button('yes', x + 186, 430, 190, 48, t('ui.yes'), { color: TF.theme.bad })) begin(ctx, false);
        return;
      }
      const buttons = [
        ['continue', () => begin(ctx, true), !s.hasSave],
        ['new_game', () => { if (s.hasSave) s.view = 'confirm'; else begin(ctx, false); }],
        ['options', () => { s.view = 'options'; }],
        ['quit', () => gdjs.evtTools.runtimeScene.stopGame(scene)],
      ];
      buttons.forEach(([id, act, disabled], i) => {
        if (ui.button(id, x, 300 + i * 68, 360, 56, t('ui.' + id), { size: 20, disabled })) act();
      });
      if (s.error) ui.text(t('error.' + s.error), 0, 590, { width: W, align: 'center', color: TF.theme.bad });
      ui.text('Solarin Studios', 0, ui.height - 32, { size: 14, width: W - 16, align: 'right', color: TF.theme.text });
    },
  });
  const begin = function (ctx, fromSave) {
    const r = TF.startGame(fromSave);
    if (r.ok) ctx.go('game'); else { ctx.s.error = r.code; ctx.s.view = 'main'; }
  };
})();
