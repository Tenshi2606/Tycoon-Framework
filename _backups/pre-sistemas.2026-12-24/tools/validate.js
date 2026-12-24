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
inCode(/'((?:icon|tile)\.[a-z_]+)'/g).forEach((id) => { if (!art.has(id)) fail('El código usa el dibujo ' + id + ', que no está en TF_Art'); });

profiles.forEach((file) => {
  needs(file, 'json', 'Una escena');
  const { profile, content, errors: merge, texts, sounds } = loadProfile(file);
  merge.forEach(fail);
  profile.content.concat(profile.sounds, ...Object.values(profile.languages)).forEach((f) => needs(f, 'json', file));
  Object.values(profile.scenes).forEach((s) => { if (!project.layouts.some((l) => l.name === s)) fail(file + ': no existe la escena ' + s); });
  if (!art.has(profile.menuBackground)) fail('Falta el dibujo ' + profile.menuBackground);

  // Textos: cada definición, cada clave escrita en el código y las mismas claves en todos los idiomas
  const ids = Object.values(content).flatMap((defs) => Object.keys(defs));
  const keys = new Set(ids.concat(inCode(/\bt\('([a-z_.A-Z]+[a-zA-Z_])'/g), inCode(/m\.fail\('(ERR_[A-Z_]+)'\)/g).map((c) => 'error.' + c)));
  Object.values(texts).forEach((table) => Object.keys(table).forEach((k) => keys.add(k)));
  Object.keys(texts).forEach((l) => keys.forEach((k) => { if (!texts[l][k]) fail('Falta el texto "' + k + '" en ' + l); }));

  // Dibujos y sonidos
  Object.keys(content).forEach((type) => Object.keys(content[type]).forEach((id) => {
    (type === 'customers' ? [id + '.idle', id + '.walk'] : [id]).forEach((a) => { if (!art.has(a)) fail('Falta el dibujo ' + a + ' (animación de TF_Art)'); });
  }));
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
