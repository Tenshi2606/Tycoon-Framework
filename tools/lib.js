// Carga el framework sin motor: lee del proyecto qué archivos de src/ usa y en qué orden, y los ejecuta con un gdjs vacío.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const project = readJson('Tycoon Framework.json');
const extension = project.eventsFunctionsExtensions.find((e) => e.name === 'TycoonFramework');
const sources = extension.sourceFiles.map((s) => s.resourceName);
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const sandbox = vm.createContext({ gdjs: {}, console: quiet });
sources.forEach((file) => vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), sandbox, { filename: file }));
const TF = sandbox.gdjs.TF;
// Los datos se crean dentro del mismo contexto que el código, como en el juego.
const parse = vm.runInContext('JSON.parse', sandbox);
const load = (file) => parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const loadProfile = (file) => {
  const profile = load(file), merged = TF.mergeContent(profile.content.map(load)), texts = {};
  Object.keys(profile.languages).forEach((l) => { texts[l] = Object.assign({}, ...profile.languages[l].map(load)); });
  return { profile, content: merged.content, errors: Array.from(merged.errors), texts, sounds: Object.assign({}, ...profile.sounds.map(load)) };
};
// Perfiles que usan las escenas (primer parámetro de TycoonFramework::Run).
const profiles = [...new Set(project.layouts.flatMap((l) => l.events).flatMap((e) => e.actions || [])
  .filter((a) => a.type.value === 'TycoonFramework::Run').map((a) => JSON.parse(a.parameters[1])))];
module.exports = { ROOT, project, sources, TF, loadProfile, profiles, readJson };
