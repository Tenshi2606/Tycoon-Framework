// Introducción de Solarin Studios (animación y sonido de Lost Signal): logo, espera, fundido y menú.
// Se configura en profile.intro: { sound, hold, fade }. Cualquier tecla, clic o toque la salta.
// El objeto Intro_Logo solo existe en la escena Intro.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.screen('intro', {
    enter({ scene, ui, s }) {
      s.logo = scene.createObject('Intro_Logo');
      s.logo.setPosition((ui.width - s.logo.getWidth()) / 2, (ui.height - s.logo.getHeight()) / 2);
      s.time = -1; // empieza a contar cuando acaba la animación
    },
    draw(ctx) {
      const { scene, rt, s, dt } = ctx, cfg = rt.profile.intro, input = scene.getGame().getInputManager();
      if (!s.sounded) { s.sounded = true; TF.audio.play(scene, cfg.sound); }
      if (s.time < 0 && s.logo.hasAnimationEnded()) s.time = 0;
      if (s.time >= 0) {
        s.time += dt;
        s.logo.setOpacity(255 * (1 - Math.max(0, s.time - cfg.hold) / cfg.fade));
      }
      if (s.time > cfg.hold + cfg.fade || input.anyKeyReleased() || input.isMouseButtonReleased(0)) ctx.go('menu');
    },
  });
})();
