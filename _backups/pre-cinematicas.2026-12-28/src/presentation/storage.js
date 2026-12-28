// Archivos guardados con el Storage de GDevelop: ajustes y partidas (cada hueco, con copia de la anterior).
(function () {
  'use strict';
  const TF = gdjs.TF;
  const read = function (file, key) {
    const v = new gdjs.Variable();
    if (!gdjs.evtTools.storage.elementExistsInJSONFile(file, key)) return null;
    gdjs.evtTools.storage.readStringFromJSONFile(file, key, null, v);
    try { return JSON.parse(v.getAsString()); } catch (e) { return null; }
  };
  const write = (file, key, value) => gdjs.evtTools.storage.writeStringInJSONFile(file, key, JSON.stringify(value));

  // El primer hueco usa el nombre de siempre: así se conservan las partidas de versiones anteriores.
  const fileOf = (profileId, slot) => 'TF_' + profileId + (slot > 1 ? '_' + slot : '');

  TF.storage = {
    settings: (profileId) => read('TF_' + profileId + '_settings', 'settings') || {},
    saveSettings: (profileId, s) => write('TF_' + profileId + '_settings', 'settings', s),
    // Resumen de un hueco ({} si es de una versión sin resumen) o null si está vacío.
    info(profileId, slot) {
      const file = fileOf(profileId, slot);
      return read(file, 'main') || read(file, 'backup') ? read(file, 'info') || {} : null;
    },
    saveGame(app, slot, info) {
      const file = fileOf(app.profile.id, slot), previous = read(file, 'main'), snap = app.snapshot();
      if (previous) write(file, 'backup', previous);
      write(file, 'main', snap);
      write(file, 'info', info || {});
      return JSON.stringify(read(file, 'main')) === JSON.stringify(snap); // el motor no avisa si no pudo escribir
    },
    // Prueba la partida y, si no sirve, la copia. Devuelve el resultado de app.restore.
    loadGame(app, slot) {
      const file = fileOf(app.profile.id, slot), main = app.restore(read(file, 'main'));
      if (main.ok) return main;
      TF.log.write('warn', 'Storage', 'La partida no se puede cargar (' + main.code + '); se prueba la copia');
      return app.restore(read(file, 'backup'));
    },
  };
})();
