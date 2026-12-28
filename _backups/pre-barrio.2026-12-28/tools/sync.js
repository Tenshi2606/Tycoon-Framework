// Registra en el proyecto de GDevelop los archivos nuevos de src/, content/ y assets/, y quita los que ya no existen.
// Un PNG nuevo en assets/sprites crea su animación en TF_Art: "item.vodka.png" -> "item.vodka"; "x.walk_1.png" y "x.walk_2.png" -> "x.walk".
// No cambia lo que ya está. Uso, con GDevelop cerrado: tools\run.cmd sync
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), FILE = path.join(ROOT, 'Tycoon Framework.json');
const before = fs.readFileSync(FILE, 'utf8'), project = JSON.parse(before), report = [];
const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(dir + '/' + e.name) : dir + '/' + e.name));
const files = ['src', 'content', 'assets'].flatMap(walk), exists = new Set(files);

// Recursos
const kinds = { '.js': 'javascript', '.json': 'json', '.png': 'image', '.wav': 'audio', '.ogg': 'audio', '.mp3': 'audio', '.ttf': 'font', '.otf': 'font' };
const list = project.resources.resources, gone = new Set();
project.resources.resources = list.filter((r) => {
  if (!/^(src|content|assets)\//.test(r.file) || exists.has(r.file)) return true;
  gone.add(r.name);
  report.push('- ' + r.file);
  return false;
});
const known = new Set(list.map((r) => r.file));
files.filter((f) => !known.has(f) && kinds[path.extname(f).toLowerCase()]).forEach((file) => {
  const kind = kinds[path.extname(file).toLowerCase()], music = path.basename(file).startsWith('music');
  const extra = kind === 'image' ? { smoothed: false } : kind === 'audio' ? { preloadAsMusic: music, preloadAsSound: !music, preloadInCache: false } : {};
  project.resources.resources.push({ file, kind, metadata: '', name: file, userAdded: true, ...extra });
  report.push('+ ' + file);
});

// JavaScript de la extensión: primero core, después modules y al final presentation
const extension = project.eventsFunctionsExtensions.find((e) => e.name === 'TycoonFramework');
extension.sourceFiles = extension.sourceFiles.filter((s) => !gone.has(s.resourceName));
const group = (f) => ['src/core/', 'src/modules/', 'src/presentation/'].findIndex((g) => f.startsWith(g));
files.filter((f) => f.endsWith('.js') && f.startsWith('src/') && !extension.sourceFiles.some((s) => s.resourceName === f)).forEach((f) => {
  if (group(f) < 0) { report.push('! ' + f + ' no está en core, modules ni presentation: no se registra'); return; }
  const at = extension.sourceFiles.findIndex((s) => group(s.resourceName) > group(f));
  extension.sourceFiles.splice(at < 0 ? extension.sourceFiles.length : at, 0, { resourceName: f, includePosition: 'last' });
});

// Dibujos: animaciones de TF_Art
const art = project.objects.find((o) => o.name === 'TF_Art');
art.animations = art.animations.filter((a) => !a.directions.every((d) => d.sprites.every((s) => gone.has(s.image))));
const frame = (image) => ({
  hasCustomCollisionMask: false, image, points: [], originPoint: { name: 'origine', x: 0, y: 0 }, centerPoint: { automatic: true, name: 'centre', x: 0, y: 0 }, customCollisionMask: [],
});
const sprites = {};
files.filter((f) => /^assets\/sprites\/(?!ui\.).*\.png$/.test(f)).sort().forEach((f) => { const id = path.basename(f, '.png').replace(/_\d+$/, ''); (sprites[id] = sprites[id] || []).push(f); });
Object.keys(sprites).filter((id) => !art.animations.some((a) => a.name === id)).forEach((id) => {
  art.animations.push({ name: id, useMultipleDirections: false, directions: [{ looping: sprites[id].length > 1, timeBetweenFrames: 0.16, sprites: sprites[id].map(frame) }] });
  report.push('+ dibujo ' + id);
});

const after = JSON.stringify(project, null, 2);
if (!report.length) console.log('Nada que registrar');
else {
  fs.mkdirSync(path.join(ROOT, '_backups'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, '_backups', 'Tycoon Framework.antes-de-sync.json'), before);
  fs.writeFileSync(FILE, after);
  console.log(report.join('\n') + '\nHecho. Copia anterior en _backups. Si GDevelop estaba abierto, ciérralo sin guardar y vuelve a abrir el proyecto.');
}
