// Validación de definiciones. La usan el arranque del juego y tools/validate.js.
// Esquema: { campo: 'number' | 'signed' (admite negativos) | 'string' | 'boolean' | 'size' | 'cells' | 'rect' | 'object' | 'effects' | 'ref:<tipo>' | 'amounts:<tipo>' | 'list:<registro de TF>' | 'refs:<tipo>' | 'range' | 'options' | 'steps' }, con '?' al final si es opcional.
(function () {
  'use strict';
  const TF = gdjs.TF;
  // Campos que admite cualquier definición: bloqueada hasta ese nivel o hasta terminar esa investigación.
  const COMMON = { level: 'number?', research: 'ref:research?' };
  // Una decisión de un suceso
  const OPTION = ['id', 'cash', 'reputation', 'xp', 'effects', 'days'];
  // Un paso de una cinemática (presentation/movie.js)
  const STEP = { text: 'string', who: 'string', art: 'string', title: 'string', picture: 'string', dark: 'number', camera: '', zoom: 'number', seconds: 'number', fade: 'range', actor: 'object', vfx: 'ref:vfx', sound: 'string' };
  const pair = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger);
  const positive = (v) => typeof v === 'number' && isFinite(v) && v >= 0;

  const check = function (rule, value, content) {
    const [kind, type] = rule.split(':');
    if (kind === 'number') return positive(value) ? '' : 'debe ser un número de 0 en adelante';
    if (kind === 'signed') return typeof value === 'number' && isFinite(value) ? '' : 'debe ser un número';
    if (kind === 'string' || kind === 'boolean') return typeof value === kind ? '' : 'debe ser ' + kind;
    if (kind === 'size') return pair(value) && value[0] > 0 && value[1] > 0 ? '' : 'debe ser [ancho, alto] en celdas';
    if (kind === 'cells') return Array.isArray(value) && value.every(pair) ? '' : 'debe ser una lista de [x, y]';
    if (kind === 'rect') return Array.isArray(value) && value.length === 4 && value.every(Number.isInteger) && value[2] > 0 && value[3] > 0 ? '' : 'debe ser [x, y, ancho, alto] en celdas';
    if (kind === 'range') return Array.isArray(value) && value.length === 2 && value.every((n) => typeof n === 'number') ? '' : 'debe ser una lista de dos números';
    if (kind === 'refs') {
      const bad = Array.isArray(value) ? value.find((id) => !(content[type] || {})[id]) : String(value);
      return bad === undefined ? '' : 'tiene "' + bad + '", que no existe en ' + type;
    }
    if (kind === 'options') {
      if (!Array.isArray(value) || !value.length) return 'debe ser una lista de decisiones';
      const bad = value.find((o) => !o.id || Object.keys(o).some((k) => OPTION.indexOf(k) < 0) || check('effects', o.effects, content));
      if (bad) return 'tiene una decisión incorrecta: ' + JSON.stringify(bad);
      return value.some((o) => !(o.cash < 0)) ? '' : 'necesita una decisión que no cueste dinero';
    }
    if (kind === 'steps') {
      if (!Array.isArray(value) || !value.length) return 'debe ser una lista de pasos';
      for (const s of value) for (const k of Object.keys(s)) {
        const why = STEP[k] === undefined ? 'no se conoce' : k === 'camera' ? (typeof s[k] === 'string' || pair(s[k]) ? '' : 'debe ser un sitio o [x, y]') : check(STEP[k], s[k], content);
        if (why) return 'tiene un paso incorrecto: "' + k + '" ' + why;
      }
      return '';
    }
    if (kind === 'object') return value && typeof value === 'object' && !Array.isArray(value) ? '' : 'debe ser { campo: valor }';
    if (kind === 'effects') {
      const bad = Object.keys(value || {}).find((id) => !TF.stats[id] || typeof value[id] !== 'number');
      return bad ? 'tiene "' + bad + '"; las bonificaciones que existen son: ' + Object.keys(TF.stats).join(', ') : '';
    }
    if (kind === 'list') {
      const bad = Array.isArray(value) ? value.find((id) => !TF[type][id]) : String(value);
      return bad === undefined ? '' : 'tiene "' + bad + '"; se puede usar: ' + Object.keys(TF[type]).join(', ');
    }
    const defs = content[type] || {};
    if (kind === 'ref') return defs[value] ? '' : 'apunta a "' + value + '", que no existe en ' + type;
    if (kind === 'amounts') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return 'debe ser { id: cantidad }';
      const bad = Object.keys(value).find((id) => !defs[id] || !(value[id] > 0));
      return bad ? 'tiene "' + bad + '", que no existe en ' + type + ' o no tiene cantidad mayor que 0' : '';
    }
    return 'usa una regla desconocida: ' + rule;
  };

  TF.validateContent = function (content) {
    const errors = [];
    Object.keys(content).forEach((type) => {
      const schema = TF.contentTypes[type] && Object.assign({}, COMMON, TF.contentTypes[type]);
      if (!schema) { errors.push('Tipo de contenido desconocido: ' + type); return; }
      Object.keys(content[type]).forEach((id) => {
        const def = content[type][id];
        Object.keys(schema).forEach((field) => {
          const optional = schema[field].endsWith('?');
          if (def[field] === undefined) { if (!optional) errors.push(id + ': falta "' + field + '"'); return; }
          const why = check(schema[field].replace('?', ''), def[field], content);
          if (why) errors.push(id + ': "' + field + '" ' + why);
        });
        Object.keys(def).forEach((field) => { if (!schema[field]) errors.push(id + ': campo desconocido "' + field + '"'); });
      });
    });
    return errors;
  };

  // Une varios archivos { tipo: { id: def } } en uno. Un id repetido es un error.
  TF.mergeContent = function (files) {
    const content = {}, errors = [];
    files.forEach((file) => Object.keys(file).forEach((type) => {
      content[type] = content[type] || {};
      Object.keys(file[type]).forEach((id) => {
        if (content[type][id]) errors.push('ID repetido: ' + id);
        content[type][id] = file[type][id];
      });
    }));
    return { content, errors };
  };
})();
