// Archivos guardados con el Storage de GDevelop: ajustes y partida (con copia de la anterior).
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

  TF.storage = {
    settings: (profileId) => read('TF_' + profileId + '_settings', 'settings') || {},
    saveSettings: (profileId, s) => write('TF_' + profileId + '_settings', 'settings', s),
    hasGame: (profileId) => !!(read('TF_' + profileId, 'main') || read('TF_' + profileId, 'backup')),
    saveGame(app) {
      const file = 'TF_' + app.profile.id, previous = read(file, 'main'), snap = app.snapshot();
      if (previous) write(file, 'backup', previous);
      write(file, 'main', snap);
      return JSON.stringify(read(file, 'main')) === JSON.stringify(snap); // el motor no avisa si no pudo escribir
    },
    // Prueba la partida y, si no sirve, la copia. Devuelve el resultado de app.restore.
    loadGame(app) {
      const file = 'TF_' + app.profile.id, main = app.restore(read(file, 'main'));
      if (main.ok) return main;
      TF.log.write('warn', 'Storage', 'La partida no se puede cargar (' + main.code + '); se prueba la copia');
      return app.restore(read(file, 'backup'));
    },
  };
})();
