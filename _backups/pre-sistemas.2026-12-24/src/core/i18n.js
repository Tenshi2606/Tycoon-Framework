// Localización. Un archivo por idioma: { "clave": "texto con {parametros}" }.
// Las definiciones usan su propio id como clave: el nombre de "item.lemon" es el texto "item.lemon".
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.i18n = {
    base: '', current: '', texts: {}, // texts[idioma][clave]
    load(language, table) { this.texts[language] = Object.assign(this.texts[language] || {}, table); },
    languages() { return Object.keys(this.texts); },
    set(language) {
      if (!this.texts[language]) return false;
      this.current = language;
      return true;
    },
  };
  TF.t = function (key, params) {
    const L = TF.i18n;
    let text = (L.texts[L.current] || {})[key];
    if (text === undefined) {
      TF.log.once('warn', 'i18n', 'Falta "' + key + '" en ' + L.current);
      text = (L.texts[L.base] || {})[key];
    }
    if (text === undefined) return key;
    return params ? text.replace(/\{(\w+)\}/g, (all, name) => (params[name] === undefined ? all : params[name])) : text;
  };
})();
