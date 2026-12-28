// Sonido por id. Cada sonido es una entrada de "sounds" en content/*/sounds.json: { resource, volume 0-100 }.
(function () {
  'use strict';
  const TF = gdjs.TF, MUSIC = 1;
  TF.audio = {
    sounds: {}, soundVolume: 80, musicVolume: 50, current: '',
    play(scene, id) {
      const s = this.sounds[id];
      if (!s) { TF.log.once('warn', 'Audio', 'Sonido sin definir: ' + id); return; }
      gdjs.evtTools.sound.playSound(scene, s.resource, false, (s.volume * this.soundVolume) / 100, 1);
    },
    // Música de fondo; '' la para. Pedir la que ya suena solo ajusta el volumen.
    music(scene, id) {
      const s = this.sounds[id], volume = s ? (s.volume * this.musicVolume) / 100 : 0;
      if (id === this.current) { if (s) gdjs.evtTools.sound.setMusicOnChannelVolume(scene, MUSIC, volume); return; }
      gdjs.evtTools.sound.stopMusicOnChannel(scene, MUSIC);
      this.current = id;
      if (s) gdjs.evtTools.sound.playMusicOnChannel(scene, s.resource, MUSIC, true, volume, 1);
    },
  };
})();
