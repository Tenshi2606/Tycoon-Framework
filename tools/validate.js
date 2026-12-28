// Comprueba datos, textos, dibujos, sonidos y referencias del proyecto sin abrir GDevelop. Uso: tools\run.cmd validate
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, project, sources, TF, loadProfile, profiles } = require('./lib');
const errors = [], fail = (text) => errors.push(text);

// Archivos y recursos
const resources = {};
project.resources.resources.forEach((r) => {
  if (resources[r.name]) fail('Recurso repetido en el proyecto: ' + r.name);
  resources[r.name] = r;
  if (!fs.existsSync(path.join(ROOT, r.file))) fail('El recurso ' + r.name + ' apunta a un archivo que no existe: ' + r.file);
});
const needs = (name, kind, who) => { if (!resources[name] || resources[name].kind !== kind) fail(who + ' usa ' + name + ', que no está en los recursos del proyecto como ' + kind); };
sources.forEach((s) => needs(s, 'javascript', 'La extensión TycoonFramework'));
const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(dir + '/' + e.name) : dir + '/' + e.name));
walk('src').filter((f) => f.endsWith('.js') && sources.indexOf(f) < 0).forEach((f) => fail(f + ' no está en los archivos JavaScript de la extensión TycoonFramework'));

// Dibujos: animaciones de TF_Art
const art = new Set();
project.objects.find((o) => o.name === 'TF_Art').animations.forEach((a) => {
  if (art.has(a.name)) fail('Animación repetida en TF_Art: ' + a.name);
  art.add(a.name);
  a.directions.forEach((d) => d.sprites.forEach((s) => needs(s.image, 'image', 'TF_Art/' + a.name)));
});
const code = sources.map((s) => fs.readFileSync(path.join(ROOT, s), 'utf8')).join('\n');
const inCode = (re) => [...new Set([...code.matchAll(re)].map((m) => m[1]))];
inCode(/'((?:icon|tile|fx)\.[a-z_]+)'/g).forEach((id) => { if (!art.has(id) && !art.has(id + '_a')) fail('El código usa el dibujo ' + id + ', que no está en TF_Art'); });

// Eventos que publica cada módulo: { Modulo: ['Modulo.Evento'] }
const emits = {};
sources.forEach((s) => {
  const text = fs.readFileSync(path.join(ROOT, s), 'utf8'), id = (text.match(/TF\.module\(\{\s*id: '(\w+)'/) || [])[1];
  if (id) emits[id] = [...text.matchAll(/emit\('(\w+)'/g)].map((m) => id + '.' + m[1]);
});
Object.keys(TF.modules).forEach((id) => { emits[id] = (emits[id] || []).concat(TF.modules[id].emits.map((e) => id + '.' + e)); });

profiles.forEach((file) => {
  needs(file, 'json', 'Una escena');
  const { profile, content, errors: merge, texts, sounds } = loadProfile(file);
  merge.forEach(fail);
  profile.content.concat(profile.sounds, ...Object.values(profile.languages)).forEach((f) => needs(f, 'json', file));
  Object.values(profile.scenes).forEach((s) => { if (!project.layouts.some((l) => l.name === s)) fail(file + ': no existe la escena ' + s); });
  if (!art.has(profile.menuBackground)) fail('Falta el dibujo ' + profile.menuBackground);

  // Textos: cada definición, cada clave escrita en el código y las mismas claves en todos los idiomas
  const ids = Object.values(content).flatMap((defs) => Object.keys(defs));
  const named = Object.keys(content).filter((type) => ['vfx', 'looks', 'cinematics'].indexOf(type) < 0).flatMap((type) => Object.keys(content[type])); // efectos y aspectos no se nombran
  const keys = new Set(named.concat(inCode(/\bt\('([a-z_.A-Z]+[a-zA-Z_])'/g), inCode(/'(ERR_[A-Z_]+)'/g).map((c) => 'error.' + c)));
  const events = new Set(Object.values(emits).flat());
  Object.values(content.placeables || {}).forEach((d) => keys.add('category.' + d.category));
  Object.keys(TF.stats).forEach((id) => keys.add('stat.' + id));
  Object.keys(TF.tasks).forEach((id) => keys.add('task.' + id));
  inCode(/amount[^\n]*reason: '([a-z_]+)'/g).forEach((id) => keys.add('reason.' + id));
  inCode(/leave\(m, c, '([a-z_]+)'\)/g).filter((r) => r !== 'paid').forEach((r) => keys.add('ui.lost.' + r));
  inCode(/TF\.panel\('([a-z_]+)'/g).forEach((id) => keys.add('ui.tab.' + id));
  (profile.eventToasts || []).forEach((e) => keys.add('toast.' + e));
  Object.keys(content.incidents || {}).forEach((id) => { keys.add(id + '.text'); content.incidents[id].options.forEach((o) => keys.add(id + '.' + o.id)); });
  Object.keys(content.roles || {}).concat(Object.keys(content.difficulties || {}), Object.keys(content.research || {})).forEach((id) => keys.add(id + '.text'));
  Object.values(content.vfx || {}).forEach((d) => { if (d.text) keys.add(d.text); });
  const films = content.cinematics || {}, story = (profile.create || {}).story;
  if (story && !films[story]) fail('create.story usa ' + story + ', que no existe en cinematics');
  Object.keys(films).forEach((id) => films[id].steps.forEach((s) => {
    [s.text, s.title].filter(Boolean).forEach((k) => keys.add(k));
    if (s.who && s.who !== 'owner') keys.add(s.who);
    if (s.sound && !sounds[s.sound]) fail(id + ': sonido sin definir ' + s.sound);
    [s.art, s.picture, s.actor && s.actor.look && s.actor.look + '.walk'].filter((a) => a && a !== 'owner').forEach((a) => { if (!art.has(a)) fail(id + ': falta el dibujo ' + a); });
  }));
  (profile.help || []).forEach((id) => { keys.add('help.' + id); keys.add('help.' + id + '.text'); });
  if (profile.doorSound && !sounds[profile.doorSound]) fail('Sonido sin definir: ' + profile.doorSound);
  const view = profile.scenery || {};
  (view.houses || []).concat(Object.keys(view.plants || {}), view.lamp || []).forEach((a) => { if (!art.has(a)) fail('scenery: falta el dibujo ' + a); });

  // Eventos y consultas nombrados en los datos
  Object.keys(profile.eventSounds).concat(profile.eventToasts || [], Object.keys(profile.eventVfx || {}), Object.keys(((profile.modules.Research || {}).config || {}).points || {}), Object.values(content.contracts || {}).map((c) => c.event), Object.keys((profile.modules.Progression || { config: {} }).config.xp || {}), Object.values(content.objectives || {}).concat(Object.values(content.achievements || {})).map((o) => o.event).filter(Boolean), Object.values(films).map((c) => c.on).filter((e) => e && e !== 'start'))
    .forEach((e) => { if (!events.has(e)) fail('Los datos usan el evento ' + e + ', que ningún módulo publica'); });
  Object.values(profile.eventVfx || {}).flat().forEach((id) => { if (!(content.vfx || {})[id]) fail('eventVfx usa ' + id + ', que no existe'); });
  const goals = Object.assign({}, content.objectives, content.achievements);
  Object.keys(goals).forEach((id) => {
    const o = goals[id], [mod, query] = (o.query || '.').split('.');
    if (!o.event === !o.query) fail(id + ': necesita "event" o "query", uno de los dos');
    if (o.query && !(TF.modules[mod] && TF.modules[mod].queries[query])) fail(id + ': no existe la consulta ' + o.query);
  });
  Object.values(texts).forEach((table) => Object.keys(table).forEach((k) => keys.add(k)));
  Object.keys(texts).forEach((l) => keys.forEach((k) => { if (!texts[l][k]) fail('Falta el texto "' + k + '" en ' + l); }));

  // Dibujos y sonidos
  Object.keys(content).forEach((type) => Object.keys(content[type]).forEach((id) => {
    const def = content[type][id];
    const names = { walk: [id + '.idle', id + '.walk'], none: [] }[TF.contentArt[type]] || [id].concat(def.rotates ? id + '.side' : [], def.joins ? id + '.top' : [], def.opens ? id + '.closed' : []);
    if (type === 'styles') names.push(...(def.kind === 'floor' ? [def.asset + '_a', def.asset + '_b'] : [def.asset]));
    if (type === 'vfx' && def.sprite) names.push(def.sprite);
    names.forEach((a) => { if (!art.has(a)) fail('Falta el dibujo ' + a + ' (animación de TF_Art)'); });
  }));
  (((profile.modules.Company || {}).config || {}).logos || []).forEach((a) => { if (!art.has(a)) fail('Falta el dibujo ' + a); });
  Object.keys(sounds).forEach((id) => needs(sounds[id].resource, 'audio', 'El sonido ' + id));
  Object.values(profile.eventSounds).concat(Object.values(profile.music).filter(Boolean), profile.intro.sound)
    .forEach((id) => { if (!sounds[id]) fail('Sonido sin definir: ' + id); });

  // Reglas entre tipos de contenido
  const stations = new Set(Object.values(content.placeables || {}).map((p) => p.station));
  Object.keys(content.recipes || {}).forEach((id) => { if (!stations.has(content.recipes[id].station)) fail(id + ': ningún mueble tiene la estación "' + content.recipes[id].station + '"'); });

  // Arranque completo: módulos, dependencias y muebles iniciales
  const before = TF.log.entries.length;
  TF.createApp(profile, content, 1);
  TF.log.entries.slice(before).forEach((e) => fail(e.source + ': ' + e.text));
  console.log(profile.id + ': ' + ids.length + ' definiciones, ' + Object.keys(texts).length + ' idiomas, ' + keys.size + ' textos, ' + Object.keys(profile.modules).length + ' módulos');
});

errors.forEach((e) => console.log('ERROR  ' + e));
console.log(errors.length ? errors.length + ' errores' : 'Todo correcto');
process.exitCode = errors.length ? 1 : 0;
