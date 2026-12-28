// Dibuja los placeholders en pixel art de assets/sprites con una paleta común. No es arte generado con IA.
// Uso: tools\run.cmd placeholders        (solo crea los que faltan)
//      tools\run.cmd placeholders --force (rehace todos: PISA lo que hayas dibujado encima)
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUT = path.join(__dirname, '..', 'assets', 'sprites');
const P = {
  k: '#18142a', wd: '#4a2c2a', w: '#7a4a35', wl: '#a86f48', wh: '#cf9a62', m: '#5b6178', ml: '#9aa3b8', mh: '#dfe6ee', g: '#3f7d4e', gl: '#6fb65f',
  r: '#b8433f', rl: '#e0705a', y: '#e8a33d', yl: '#f9d56e', b: '#3b5b92', bl: '#6c97cf', p: '#5c4a6e', pl: '#8a6fa0', c: '#f4ead8', s: '#e8b48c', sd: '#c08560', br: '#5a3a22',
};
const rgba = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255);

class Img {
  constructor(w, h) { this.w = w; this.h = h; this.d = Buffer.alloc(w * h * 4); }
  px(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) Buffer.from(rgba(P[c] || c)).copy(this.d, (y * this.w + x) * 4); return this; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); return this; }
  // Caja con contorno oscuro, luz arriba y sombra abajo: da el mismo aspecto a todos los muebles.
  block(x, y, w, h, c, light, dark) { return this.rect(x, y, w, h, 'k').rect(x + 1, y + 1, w - 2, h - 2, c).rect(x + 1, y + 1, w - 2, 1, light).rect(x + 1, y + h - 2, w - 2, 1, dark); }
  oval(cx, cy, rx, ry, c) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + 0.6) + (y * y) / (ry * ry + 0.6) <= 1) this.px(cx + x, cy + y, c); return this; }
  put(o, ox, oy) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const i = (y * o.w + x) * 4; if (o.d[i + 3] && x + ox >= 0 && y + oy >= 0 && x + ox < this.w && y + oy < this.h) o.d.copy(this.d, ((y + oy) * this.w + x + ox) * 4, i, i + 4); } return this; }
  png() {
    const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([n, b, c]); };
    const head = Buffer.alloc(13); head.writeUInt32BE(this.w, 0); head.writeUInt32BE(this.h, 4); head[8] = 8; head[9] = 6;
    const rows = []; for (let y = 0; y < this.h; y++) rows.push(Buffer.from([0]), this.d.subarray(y * this.w * 4, (y + 1) * this.w * 4));
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
  }
}
const I = (w, h) => new Img(w, h), all = {};
const chair = (i, x) => i.block(x + 8, 6, 16, 8, 'wd', 'w', 'k').block(x + 7, 12, 18, 14, 'r', 'rl', 'wd').rect(x + 8, 26, 2, 4, 'k').rect(x + 22, 26, 2, 4, 'k');
const counter = () => I(32, 32).block(0, 6, 32, 26, 'w', 'wh', 'wd').rect(1, 7, 30, 7, 'wl').rect(1, 14, 30, 1, 'wd').rect(10, 16, 1, 14, 'wd').rect(21, 16, 1, 14, 'wd');

// Suelo, pared y puerta
const floor = (a, line) => { const i = I(32, 32).rect(0, 0, 32, 32, a); for (let y = 7; y < 32; y += 8) i.rect(0, y, 32, 1, line); return i.rect(9, 0, 1, 7, line).rect(23, 8, 1, 7, line).rect(13, 16, 1, 7, line).rect(27, 24, 1, 7, line); };
all['tile.floor_a'] = floor('#8a5a3c', '#7a4c33');
all['tile.floor_b'] = floor('#84553a', '#744831');
all['tile.wall'] = I(32, 32).rect(0, 0, 32, 32, 'p').rect(0, 0, 32, 3, 'k').rect(0, 18, 32, 2, 'wl').rect(0, 20, 32, 12, 'wd').rect(5, 23, 9, 7, 'w').rect(19, 23, 9, 7, 'w').rect(0, 31, 32, 1, 'k').rect(15, 4, 1, 14, 'pl');
all['tile.door'] = I(32, 32).block(3, 4, 26, 24, 'g', 'gl', 'k').rect(6, 8, 20, 1, 'gl').rect(6, 23, 20, 1, 'gl').rect(11, 13, 2, 6, 'c').rect(13, 15, 5, 2, 'c').rect(18, 13, 2, 6, 'c');
// Muebles
all['placeable.table_two'] = (() => { const i = I(96, 32); chair(i, 0); chair(i, 64); return i.block(35, 5, 26, 20, 'wl', 'wh', 'w').rect(46, 25, 4, 6, 'k').oval(48, 13, 3, 2, 'yl').px(48, 11, 'r'); })();
all['placeable.stool'] = I(32, 32).oval(16, 15, 9, 6, 'k').oval(16, 14, 8, 5, 'r').oval(15, 13, 5, 2, 'rl').rect(11, 20, 2, 9, 'k').rect(19, 20, 2, 9, 'k').rect(13, 25, 6, 1, 'm');
all['placeable.counter'] = counter();
all['placeable.beer_tap'] = counter().block(8, 0, 16, 9, 'ml', 'mh', 'm').rect(11, 1, 2, 6, 'y').rect(19, 1, 2, 6, 'r').rect(11, 9, 2, 2, 'k').rect(19, 9, 2, 2, 'k');
all['placeable.coffee_machine'] = counter().block(5, 0, 22, 13, 'r', 'rl', 'k').rect(8, 3, 16, 3, 'mh').rect(12, 7, 8, 5, 'k').rect(14, 9, 4, 3, 'c');
all['placeable.mixing_station'] = counter().rect(5, 2, 4, 9, 'k').rect(6, 3, 2, 8, 'gl').rect(12, 1, 4, 10, 'k').rect(13, 2, 2, 9, 'y').block(19, 2, 8, 9, 'ml', 'mh', 'm');
all['placeable.fridge'] = I(32, 32).block(4, 0, 24, 31, 'ml', 'mh', 'm').rect(5, 11, 22, 1, 'k').rect(23, 4, 2, 5, 'k').rect(23, 14, 2, 8, 'k').rect(7, 14, 8, 6, 'bl');
all['placeable.plant'] = I(32, 32).block(10, 21, 12, 10, 'r', 'rl', 'wd').oval(16, 13, 9, 9, 'k').oval(16, 13, 8, 8, 'g').oval(13, 10, 3, 3, 'gl').oval(20, 14, 2, 3, 'gl');
all['placeable.jukebox'] = I(32, 32).block(5, 0, 22, 31, 'p', 'pl', 'k').rect(8, 3, 16, 9, 'y').rect(10, 5, 12, 5, 'yl').rect(8, 14, 16, 2, 'rl').rect(8, 18, 16, 9, 'k').rect(10, 19, 2, 7, 'bl').rect(15, 19, 2, 7, 'bl').rect(20, 19, 2, 7, 'bl');
all['placeable.table_two.side'] = (() => { const i = I(32, 96); chair(i, 0); i.put(I(32, 32).block(8, 6, 16, 8, 'wd', 'w', 'k').block(7, 12, 18, 14, 'r', 'rl', 'wd').rect(8, 26, 2, 4, 'k').rect(22, 26, 2, 4, 'k'), 0, 64); return i.block(4, 34, 24, 24, 'wl', 'wh', 'w').rect(6, 58, 3, 4, 'k').rect(23, 58, 3, 4, 'k').oval(16, 45, 3, 2, 'yl').px(16, 43, 'r'); })();
all['placeable.table_four'] = (() => { const i = I(96, 96), c = I(32, 32); chair(c, 0); return i.put(c, 32, 0).put(c, 0, 32).put(c, 64, 32).block(33, 30, 30, 32, 'wl', 'wh', 'w').rect(36, 62, 3, 4, 'k').rect(57, 62, 3, 4, 'k').oval(48, 45, 6, 4, 'c').oval(48, 45, 3, 2, 'gl').put(c, 32, 64); })();
all['placeable.shelf'] = I(32, 32).block(3, 0, 26, 31, 'w', 'wh', 'wd').rect(5, 3, 22, 7, 'wd').rect(5, 12, 22, 7, 'wd').rect(5, 21, 22, 7, 'wd').rect(6, 5, 4, 5, 'gl').rect(12, 4, 3, 6, 'y').rect(18, 5, 6, 5, 'r').rect(7, 14, 7, 5, 'wh').rect(17, 13, 3, 6, 'bl').rect(22, 14, 3, 5, 'gl').rect(6, 23, 9, 5, 'wl').rect(18, 22, 7, 6, 'c');
all['placeable.lamp'] = I(32, 32).oval(16, 29, 6, 2, 'k').rect(15, 12, 2, 17, 'm').oval(16, 9, 10, 7, 'k').oval(16, 9, 9, 6, 'y').oval(16, 10, 6, 4, 'yl');
// Productos y recetas: 16x16
const glass = (liquid, top) => I(16, 16).rect(4, 3, 8, 12, 'k').rect(5, 4, 6, 10, liquid).rect(5, 4, 6, 2, top).rect(5, 6, 1, 7, 'c');
all['item.beer'] = I(16, 16).block(3, 2, 10, 13, 'w', 'wh', 'wd').rect(3, 5, 10, 1, 'ml').rect(3, 11, 10, 1, 'ml').rect(6, 7, 4, 3, 'yl');
all['item.lemon'] = I(16, 16).oval(8, 8, 6, 5, 'k').oval(8, 8, 5, 4, 'yl').rect(5, 6, 3, 1, 'c').rect(13, 8, 2, 1, 'k');
all['item.sugar'] = I(16, 16).block(3, 3, 10, 12, 'c', '#ffffff', 'wh').rect(5, 7, 6, 4, 'bl').rect(5, 1, 6, 2, 'k');
all['item.coffee_beans'] = I(16, 16).block(3, 2, 10, 13, 'br', 'w', 'k').oval(8, 9, 3, 3, 'wh').rect(8, 6, 1, 7, 'br');
all['item.rum'] = I(16, 16).rect(6, 0, 4, 5, 'k').rect(7, 1, 2, 4, 'wh').block(4, 5, 8, 10, 'y', 'yl', 'w').rect(5, 8, 6, 3, 'c');
all['item.mint'] = I(16, 16).oval(5, 7, 4, 3, 'k').oval(11, 7, 4, 3, 'k').oval(8, 4, 3, 3, 'k').oval(5, 7, 3, 2, 'gl').oval(11, 7, 3, 2, 'gl').oval(8, 4, 2, 2, 'g').rect(8, 7, 1, 8, 'g');
all['recipe.beer'] = glass('y', 'c').rect(12, 6, 2, 1, 'k').rect(13, 7, 1, 4, 'k').rect(12, 11, 2, 1, 'k');
all['recipe.coffee'] = I(16, 16).block(3, 6, 9, 8, 'c', '#ffffff', 'wh').rect(4, 7, 7, 2, 'br').rect(12, 8, 2, 1, 'k').rect(13, 9, 1, 2, 'k').rect(12, 11, 2, 1, 'k').rect(5, 2, 1, 3, 'ml').rect(8, 1, 1, 4, 'ml');
all['recipe.lemonade'] = glass('yl', 'yl').rect(9, 0, 1, 7, 'r').oval(11, 3, 2, 2, 'y');
all['recipe.mojito'] = glass('gl', 'mh').rect(7, 8, 2, 2, 'g').rect(9, 11, 2, 1, 'g').rect(10, 0, 1, 6, 'c').oval(5, 2, 2, 1, 'g');
// Clientes: 32x32, dos fotogramas (el segundo levanta un pie y baja la cabeza)
const person = (shirt, light, pants, hair, extra) => [0, 1].map((f) => {
  const i = I(32, 32).oval(16, 29, 7, 2, '#3a2620');
  i.rect(11, 23, 4, f ? 5 : 7, 'k').rect(17, 23, 4, 7, 'k').rect(12, 22, 3, f ? 5 : 7, pants).rect(17, 22, 3, 7, pants);
  i.block(9, 14 + f, 14, 10, shirt, light, 'k').rect(8, 16 + f, 2, 6, 's').rect(22, 16 + f, 2, 6, 's');
  i.block(10, 3 + f, 12, 12, 's', 's', 'sd').rect(10, 2 + f, 12, 4, 'k').rect(11, 3 + f, 10, 3, hair).rect(10, 5 + f, 2, 3, hair).rect(13, 9 + f, 2, 2, 'k').rect(18, 9 + f, 2, 2, 'k');
  if (extra) extra(i, f);
  return i;
});
const people = {
  'customer.regular': person('g', 'gl', 'b', 'br', (i, f) => i.rect(12, 12 + f, 8, 2, 'br')),
  'customer.student': person('y', 'yl', 'b', 'r', (i, f) => i.rect(12, 8 + f, 4, 1, 'k').rect(17, 8 + f, 4, 1, 'k').rect(9, 15 + f, 2, 8, 'p')),
  'customer.office': person('mh', '#ffffff', 'k', 'k', (i, f) => i.rect(15, 15 + f, 2, 7, 'r')),
  'customer.tourist': person('rl', 'yl', 'wh', 'yl', (i, f) => i.rect(8, 3 + f, 16, 2, 'wh').rect(11, 0 + f, 10, 3, 'wh').rect(14, 17 + f, 5, 4, 'k').px(16, 18 + f, 'bl')),
};
Object.assign(people, {
  'employee.bartender': person('k', 'm', 'k', 'br', (i, f) => i.rect(12, 16 + f, 8, 8, 'c').rect(14, 15 + f, 4, 2, 'r')),
  'employee.waiter': person('#ffffff', 'mh', 'k', 'wd', (i, f) => i.rect(11, 15 + f, 3, 8, 'k').rect(18, 15 + f, 3, 8, 'k').rect(14, 15 + f, 4, 2, 'r')),
  'employee.porter': person('b', 'bl', 'b', 'y', (i, f) => i.rect(9, 3 + f, 14, 3, 'r').rect(8, 6 + f, 6, 1, 'r')),
  'employee.expert': person('p', 'pl', 'k', 'ml', (i, f) => i.rect(15, 15 + f, 2, 7, 'yl').rect(11, 17 + f, 2, 2, 'yl')),
});
Object.keys(people).forEach((id) => { all[id + '.idle'] = people[id][0]; all[id + '.walk_1'] = people[id][0]; all[id + '.walk_2'] = people[id][1]; });
const looks = [person('r', 'rl', 'b', 'br'), person('b', 'bl', 'k', 'yl'), person('g', 'gl', 'wd', 'k', (i, f) => i.rect(13, 9 + f, 3, 1, 'k').rect(17, 9 + f, 3, 1, 'k')),
  person('p', 'pl', 'b', 'r', (i, f) => i.rect(9, 5 + f, 2, 9, 'r').rect(21, 5 + f, 2, 9, 'r')), person('y', 'yl', 'wd', 'wd', (i, f) => i.rect(9, 5 + f, 2, 10, 'wd').rect(21, 5 + f, 2, 10, 'wd')), person('mh', '#ffffff', 'b', 'ml', (i, f) => i.rect(12, 12 + f, 8, 3, 'ml'))];
['one', 'two', 'three', 'four', 'five', 'six'].forEach((n, i) => { people['look.' + n] = looks[i]; });
people['employee.owner'] = looks[0];
Object.keys(people).forEach((id) => { all[id + '.idle'] = people[id][0]; all[id + '.walk_1'] = people[id][0]; all[id + '.walk_2'] = people[id][1]; });
// Suelos y paredes de estilo. Los claros se tiñen con el color del estilo.
const tiles = (a, b) => I(32, 32).rect(0, 0, 32, 32, a).rect(0, 0, 32, 1, b).rect(0, 16, 32, 1, b).rect(0, 0, 1, 32, b).rect(16, 0, 1, 32, b).rect(17, 1, 15, 15, b).rect(1, 17, 15, 15, b);
all['tile.tiles_a'] = tiles('#e6e2da', '#c9c3b8'); all['tile.tiles_b'] = tiles('#dedad2', '#c2bcb0');
const carpet = (a, b) => { const i = I(32, 32).rect(0, 0, 32, 32, a); for (let y = 2; y < 32; y += 8) for (let x = (y % 16 < 8 ? 2 : 6); x < 32; x += 8) i.rect(x, y, 2, 2, b); return i; };
all['tile.carpet_a'] = carpet('#8c3240', '#a84a50'); all['tile.carpet_b'] = carpet('#86303e', '#a84a50');
all['tile.wall_plain'] = I(32, 32).rect(0, 0, 32, 32, '#f0f0f0').rect(0, 0, 32, 3, 'k').rect(0, 18, 32, 1, '#a0a0a0').rect(0, 19, 32, 12, '#c8c8c8').rect(0, 31, 32, 1, 'k');
all['tile.wall_brick'] = (() => { const i = I(32, 32).rect(0, 0, 32, 32, '#7a3f38'); for (let y = 3; y < 31; y += 7) for (let x = (y % 2 ? -8 : 0); x < 32; x += 16) i.rect(x + 1, y, 14, 6, '#a5584c').rect(x + 1, y, 14, 1, '#bd7060'); return i.rect(0, 0, 32, 3, 'k').rect(0, 31, 32, 1, 'k'); })();
all['tile.ground'] = (() => { const i = I(128, 128).rect(0, 0, 128, 128, '#c8c8c8'); for (let n = 0; n < 90; n++) { const x = (n * 53) % 126, y = (n * 87 + n * n) % 126; i.rect(x, y, 2, 1, n % 3 ? '#b2b2b2' : '#dedede'); } return i; })();
// Muros, puertas y muebles nuevos. El dibujo ".top" es el muro visto desde arriba, cuando sigue hacia abajo.
const wallTop = () => I(32, 32).rect(0, 0, 32, 32, 'k').rect(2, 0, 28, 32, 'pl').rect(2, 0, 3, 32, 'p');
const wallFace = () => I(32, 32).rect(0, 0, 32, 32, 'k').rect(1, 1, 30, 10, 'pl').rect(1, 12, 30, 19, 'p').rect(1, 22, 30, 2, 'wl').rect(1, 24, 30, 7, 'wd');
all['placeable.wall'] = wallFace(); all['placeable.wall.top'] = wallTop();
all['placeable.window'] = wallFace().block(5, 13, 22, 9, 'bl', 'mh', 'b').rect(15, 13, 2, 9, 'k'); all['placeable.window.top'] = wallTop().rect(12, 6, 8, 20, 'bl');
all['placeable.fence'] = I(32, 32).rect(0, 14, 32, 3, 'w').rect(0, 22, 32, 3, 'w').block(3, 9, 6, 20, 'wl', 'wh', 'wd').block(13, 9, 6, 20, 'wl', 'wh', 'wd').block(23, 9, 6, 20, 'wl', 'wh', 'wd');
all['placeable.door'] = I(32, 32).rect(0, 0, 4, 32, 'k').rect(1, 0, 2, 32, 'wl').rect(28, 0, 4, 32, 'k').rect(29, 0, 2, 32, 'wl').rect(4, 24, 24, 7, 'wd').rect(4, 25, 24, 1, 'w');
all['placeable.door.closed'] = I(32, 32).rect(0, 0, 32, 32, 'k').rect(1, 0, 30, 32, 'wl').rect(3, 2, 26, 29, 'k').rect(4, 3, 24, 28, 'w').rect(4, 3, 24, 1, 'wh').block(8, 6, 16, 9, 'bl', 'mh', 'b').rect(8, 19, 16, 9, 'wd').rect(24, 17, 2, 3, 'yl');
// El edificio (presentation/shell.js). Los muros laterales y bajos son grises: los tiñe el estilo.
all['tile.path'] = I(32, 32).rect(0, 0, 32, 32, '#8d8f9c').rect(0, 0, 32, 1, '#a3a5b1').rect(0, 0, 1, 32, '#a3a5b1').rect(0, 31, 32, 1, '#6d6f7c').rect(31, 0, 1, 32, '#6d6f7c').rect(7, 9, 3, 1, '#7d7f8c').rect(21, 20, 4, 1, '#7d7f8c').rect(14, 25, 2, 1, '#9b9da9');
// El barrio (presentation/scenery.js)
const road = () => I(32, 32).rect(0, 0, 32, 32, '#4a4c58').rect(5, 7, 3, 1, '#565866').rect(20, 22, 4, 1, '#40424c').rect(12, 28, 2, 1, '#565866');
all['tile.road'] = road();
all['tile.road_v'] = road().rect(15, 4, 2, 16, '#d8d2b8');
all['tile.road_h'] = road().rect(4, 15, 16, 2, '#d8d2b8');
const house = (wall, light, roof, roofLight) => {
  const i = I(96, 96).rect(10, 90, 76, 4, '#3a4a30').block(12, 44, 72, 48, wall, light, 'wd').block(62, 6, 10, 22, 'm', 'ml', 'k');
  for (let y = 0; y < 36; y++) { const half = 14 + y; i.rect(48 - half, 10 + y, half * 2, 1, y % 6 === 5 ? 'k' : roof).px(48 - half, 10 + y, 'k').px(47 + half, 10 + y, 'k').rect(49 - half, 10 + y, 3, 1, roofLight); }
  i.rect(34, 10, 28, 1, 'k').rect(2, 45, 92, 2, 'k').block(40, 64, 16, 28, 'w', 'wh', 'wd').rect(52, 78, 2, 3, 'yl');
  [18, 64].forEach((x) => i.block(x, 56, 16, 16, 'bl', 'mh', 'b').rect(x + 7, 57, 2, 14, 'k').rect(x + 1, 63, 14, 2, 'k').rect(x - 1, 72, 18, 3, 'wl'));
  return i;
};
all['scenery.house_red'] = house('#d9c3a0', '#f0e0c0', '#a8433f', '#d0665a');
all['scenery.house_blue'] = house('#b9c4d6', '#d8e0ee', '#3b5b92', '#6c97cf');
all['scenery.house_green'] = house('#d6a98a', '#ecc7ac', '#3f7d4e', '#6fb65f');
all['scenery.tree'] = I(32, 56).oval(16, 52, 10, 3, '#3a4a30').block(13, 34, 7, 20, 'w', 'wl', 'wd').oval(16, 22, 14, 16, 'k').oval(16, 22, 13, 15, 'g').oval(11, 15, 5, 5, 'gl').oval(21, 25, 4, 5, '#35683f').oval(18, 10, 3, 2, 'gl');
all['scenery.pine'] = (() => { const i = I(32, 56).oval(16, 52, 9, 3, '#3a4a30').block(13, 42, 6, 12, 'w', 'wl', 'wd'); [[4, 10], [15, 13], [27, 15]].forEach(([top, w]) => { for (let y = 0; y < 18; y++) { const half = 1 + Math.round((y * w) / 17); i.rect(16 - half, top + y, half * 2, 1, y > 15 ? 'k' : '#2f5e42').px(15 - half, top + y, 'k').px(16 + half, top + y, 'k').px(16 - half, top + y, 'gl'); } }); return i; })();
all['scenery.bush'] = I(32, 56).oval(16, 50, 11, 4, '#3a4a30').oval(16, 44, 12, 8, 'k').oval(16, 44, 11, 7, 'g').oval(12, 41, 4, 3, 'gl').oval(21, 45, 3, 3, '#35683f');
all['scenery.flowers'] = (() => { const i = I(32, 56); [[7, 40, 'rl'], [16, 45, 'yl'], [24, 39, 'c'], [11, 50, '#c78ad0'], [23, 50, 'rl']].forEach(([x, y, c]) => i.rect(x, y, 1, 5, 'g').rect(x - 2, y + 3, 2, 1, 'gl').oval(x, y, 2, 2, c).px(x, y, 'y')); return i; })();
all['scenery.rock'] = I(32, 56).oval(17, 50, 9, 3, '#3a4a30').oval(16, 46, 9, 6, 'k').oval(16, 46, 8, 5, 'm').oval(13, 44, 4, 2, 'ml');
all['scenery.lamppost'] = I(32, 64).oval(16, 60, 6, 2, '#3a3a44').rect(14, 14, 4, 47, 'k').rect(15, 14, 2, 46, 'm').block(9, 2, 14, 13, 'yl', 'c', 'y').rect(8, 1, 16, 2, 'k').rect(12, 58, 8, 3, 'k');
all['tile.wall_side'] = I(10, 32).rect(0, 0, 10, 32, 'k').rect(1, 0, 8, 32, '#f0f0f0').rect(1, 0, 2, 32, '#c4c4c4');
all['tile.wall_low'] = I(32, 14).rect(0, 0, 32, 14, 'k').rect(0, 1, 32, 5, '#f0f0f0').rect(0, 7, 32, 6, '#a8a8a8').rect(0, 11, 32, 2, '#808080');
all['tile.wall_corner'] = I(10, 14).rect(0, 0, 10, 14, 'k').rect(1, 0, 8, 6, '#f0f0f0').rect(1, 7, 8, 6, '#a8a8a8').rect(1, 11, 8, 2, '#808080');
all['tile.fence_side'] = I(6, 32).rect(1, 0, 4, 32, 'k').rect(2, 0, 2, 32, 'w').block(0, 2, 6, 9, 'wl', 'wh', 'wd').block(0, 18, 6, 9, 'wl', 'wh', 'wd');
all['tile.door_side'] = I(10, 32).rect(0, 0, 10, 32, 'k').rect(1, 0, 8, 2, 'wl').rect(1, 30, 8, 2, 'wl').rect(3, 2, 5, 28, 'w').rect(3, 2, 2, 28, 'wh').rect(4, 10, 3, 12, 'bl').rect(6, 24, 2, 3, 'yl');
all['tile.door_side_open'] = I(28, 40).rect(18, 4, 10, 2, 'k').rect(19, 4, 8, 2, 'wl').rect(18, 34, 10, 2, 'k').rect(19, 34, 8, 2, 'wl').rect(0, 2, 26, 8, 'k').rect(1, 3, 24, 2, 'wh').rect(1, 5, 24, 4, 'w').rect(7, 5, 11, 3, 'bl').rect(2, 5, 2, 2, 'yl');
all['tile.door_low'] = I(32, 14).rect(0, 0, 32, 14, 'k').rect(1, 1, 30, 4, 'wh').rect(1, 6, 30, 7, 'w').rect(8, 7, 16, 4, 'bl').rect(27, 8, 2, 2, 'yl');
all['tile.door_low_open'] = I(32, 26).rect(0, 0, 2, 14, 'wl').rect(30, 0, 2, 14, 'wl').rect(0, 0, 8, 26, 'k').rect(1, 1, 3, 24, 'wh').rect(4, 1, 3, 24, 'w').rect(4, 8, 2, 10, 'bl');
all['tile.door_front'] = I(32, 32).rect(2, 0, 28, 32, 'k').rect(3, 1, 26, 31, 'wl').rect(5, 3, 22, 29, 'k').rect(6, 4, 20, 28, 'w').rect(6, 4, 20, 1, 'wh').block(9, 7, 14, 9, 'bl', 'mh', 'b').rect(9, 20, 14, 9, 'wd').rect(23, 17, 2, 3, 'yl');
all['tile.door_front_open'] = I(32, 32).rect(2, 0, 28, 32, 'k').rect(3, 1, 26, 31, 'wl').rect(5, 3, 22, 29, 'k').rect(5, 3, 6, 29, 'w').rect(5, 3, 2, 29, 'wh').rect(8, 8, 2, 8, 'bl');
all['tile.window'] = I(32, 32).rect(5, 4, 22, 13, '#30283c').rect(6, 5, 20, 11, '#8c7a60').rect(7, 6, 18, 9, '#9cc4f0').rect(15, 6, 2, 9, '#8c7a60').rect(8, 7, 5, 1, '#ffffff').rect(18, 7, 5, 1, '#ffffff').rect(4, 17, 24, 2, '#8c7a60');
all['placeable.rug'] = I(32, 32).rect(2, 4, 28, 24, 'k').rect(3, 5, 26, 22, 'r').rect(5, 7, 22, 18, 'rl').rect(7, 9, 18, 14, 'r').oval(16, 16, 5, 4, 'yl');
all['placeable.neon'] = I(32, 32).block(3, 2, 26, 22, 'k', 'm', 'k').rect(7, 6, 18, 2, '#ff5fa8').rect(7, 18, 18, 2, '#5fe0ff').rect(7, 8, 2, 10, '#ff5fa8').rect(23, 8, 2, 10, '#5fe0ff').oval(16, 13, 4, 3, 'yl').rect(15, 24, 2, 7, 'm');
all['placeable.staff_sofa'] = I(64, 32).block(2, 5, 60, 14, 'b', 'bl', 'k').block(2, 14, 60, 13, 'b', 'bl', 'k').rect(31, 15, 1, 10, 'k').block(1, 10, 7, 17, 'b', 'bl', 'k').block(56, 10, 7, 17, 'b', 'bl', 'k').rect(6, 27, 3, 4, 'k').rect(55, 27, 3, 4, 'k');
all['placeable.break_machine'] = I(32, 32).block(4, 0, 24, 31, 'g', 'gl', 'k').block(7, 4, 12, 18, 'k', 'm', 'k').rect(9, 6, 3, 4, 'r').rect(13, 6, 3, 4, 'yl').rect(9, 13, 3, 4, 'bl').rect(13, 13, 3, 4, 'rl').rect(22, 6, 3, 6, 'mh').rect(8, 24, 14, 4, 'k');
all['item.wine'] = I(16, 16).rect(6, 0, 4, 6, 'k').rect(7, 1, 2, 5, 'g').block(4, 5, 8, 10, 'g', 'gl', 'k').rect(5, 8, 6, 4, 'c').rect(6, 9, 4, 2, 'r');
all['item.cocoa'] = I(16, 16).block(3, 3, 10, 12, 'br', 'w', 'k').rect(5, 6, 6, 5, 'c').oval(8, 8, 2, 2, 'br').rect(4, 1, 8, 2, 'ml');
all['recipe.hot_chocolate'] = I(16, 16).block(3, 5, 9, 9, 'r', 'rl', 'wd').rect(4, 5, 7, 2, 'br').rect(5, 4, 3, 2, 'c').rect(8, 5, 2, 1, 'c').rect(12, 8, 2, 1, 'k').rect(13, 9, 1, 2, 'k').rect(12, 11, 2, 1, 'k').rect(6, 1, 1, 2, 'ml');
all['recipe.sangria'] = glass('r', 'rl').rect(6, 8, 2, 2, 'y').rect(9, 10, 2, 2, 'yl').rect(10, 0, 1, 6, 'c');
// Logos, clima y efectos
all['logo.mug'] = I(16, 16).rect(3, 4, 8, 10, 'k').rect(4, 5, 6, 8, 'y').rect(4, 3, 6, 3, 'c').rect(11, 6, 3, 1, 'k').rect(13, 7, 1, 4, 'k').rect(11, 11, 3, 1, 'k');
all['logo.star'] = I(16, 16).rect(7, 1, 2, 3, 'yl').rect(6, 4, 4, 2, 'yl').rect(1, 6, 14, 2, 'yl').rect(3, 8, 10, 2, 'y').rect(4, 10, 8, 2, 'y').rect(3, 12, 4, 2, 'y').rect(9, 12, 4, 2, 'y');
all['logo.cat'] = I(16, 16).rect(2, 2, 3, 4, 'ml').rect(11, 2, 3, 4, 'ml').rect(2, 5, 12, 9, 'ml').rect(4, 8, 2, 2, 'gl').rect(10, 8, 2, 2, 'gl').rect(7, 10, 2, 1, 'rl').rect(5, 12, 6, 1, 'k');
all['logo.moon'] = I(16, 16).oval(8, 8, 6, 6, 'yl'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x - 11) ** 2 + (y - 6) ** 2 < 24) all['logo.moon'].d.fill(0, (y * 16 + x) * 4, (y * 16 + x) * 4 + 4);
all['logo.leaf'] = I(16, 16).oval(9, 7, 5, 5, 'g').oval(10, 6, 3, 3, 'gl').rect(3, 12, 4, 2, 'g').rect(5, 10, 3, 2, 'g');
all['logo.crown'] = I(16, 16).rect(2, 4, 2, 9, 'y').rect(7, 2, 2, 11, 'y').rect(12, 4, 2, 9, 'y').rect(2, 8, 12, 5, 'y').rect(2, 12, 12, 1, 'w').rect(5, 10, 1, 1, 'r').rect(10, 10, 1, 1, 'r').rect(7, 10, 2, 1, 'bl');
const cloud = (c, d) => I(16, 16).oval(6, 6, 4, 3, c).oval(10, 5, 3, 3, c).rect(2, 6, 12, 3, c).rect(3, 9, 10, 1, d);
all['weather.sunny'] = I(16, 16).oval(8, 8, 4, 4, 'yl').rect(7, 0, 2, 2, 'y').rect(7, 14, 2, 2, 'y').rect(0, 7, 2, 2, 'y').rect(14, 7, 2, 2, 'y').rect(2, 2, 2, 2, 'y').rect(12, 2, 2, 2, 'y').rect(2, 12, 2, 2, 'y').rect(12, 12, 2, 2, 'y');
all['weather.cloudy'] = cloud('mh', 'ml');
all['weather.rain'] = cloud('ml', 'm').rect(4, 11, 1, 3, 'bl').rect(8, 12, 1, 3, 'bl').rect(12, 11, 1, 3, 'bl');
all['weather.storm'] = cloud('m', 'k').rect(8, 9, 2, 3, 'yl').rect(6, 11, 3, 2, 'yl').rect(6, 13, 2, 2, 'y').rect(12, 11, 1, 3, 'bl');
all['weather.snow'] = cloud('mh', 'ml').rect(4, 11, 2, 2, '#ffffff').rect(8, 13, 2, 2, '#ffffff').rect(11, 11, 2, 2, '#ffffff');
all['weather.heat'] = I(16, 16).oval(8, 8, 6, 6, 'r').oval(8, 8, 4, 4, 'y').oval(8, 8, 2, 2, 'yl');
all['weather.fog'] = I(16, 16).rect(2, 4, 10, 2, 'mh').rect(4, 7, 11, 2, 'ml').rect(1, 10, 11, 2, 'mh').rect(5, 13, 9, 1, 'ml');
all['weather.wind'] = I(16, 16).rect(1, 5, 10, 1, 'mh').rect(10, 2, 1, 3, 'mh').rect(8, 2, 2, 1, 'mh').rect(1, 8, 13, 1, 'c').rect(13, 9, 1, 3, 'c').rect(11, 12, 2, 1, 'c').rect(3, 11, 6, 1, 'ml');
all['fx.fog'] = I(48, 20).oval(24, 10, 22, 7, '#e8ecf2').oval(14, 9, 11, 8, '#f2f5f8').oval(33, 11, 12, 7, '#f2f5f8');
all['fx.leaf'] = I(5, 4).rect(1, 0, 3, 2, 'y').rect(0, 1, 4, 2, 'y').px(4, 3, 'w').px(2, 1, 'yl');
all['placeable.candle'] = I(32, 32).oval(16, 26, 7, 3, 'k').oval(16, 25, 6, 2, 'y').rect(12, 13, 8, 12, 'k').rect(13, 14, 6, 10, 'c').rect(13, 14, 2, 10, '#ffffff').rect(15, 10, 2, 4, 'k').oval(16, 8, 2, 4, 'y').rect(15, 7, 2, 4, 'yl');
all['placeable.lantern'] = I(32, 32).oval(16, 29, 7, 2, 'k').rect(15, 14, 2, 15, 'm').block(10, 2, 12, 13, 'k', 'm', 'k').rect(12, 5, 8, 8, 'y').rect(14, 6, 4, 6, 'yl').rect(13, 0, 6, 2, 'k');
all['icon.market'] = I(16, 16).rect(1, 14, 14, 1, 'c').rect(1, 2, 1, 13, 'c').rect(3, 10, 2, 2, 'rl').rect(5, 8, 2, 2, 'rl').rect(7, 9, 2, 2, 'yl').rect(9, 6, 2, 2, 'gl').rect(11, 4, 2, 2, 'gl').rect(12, 2, 3, 2, 'gl').rect(13, 2, 2, 4, 'gl');
all['icon.mood'] = I(16, 16).oval(8, 8, 6, 6, 'k').oval(8, 8, 5, 5, 'yl').rect(5, 6, 2, 2, 'k').rect(9, 6, 2, 2, 'k').rect(5, 10, 1, 1, 'k').rect(6, 11, 4, 1, 'k').rect(10, 10, 1, 1, 'k');
all['icon.close'] = (() => { const i = I(16, 16); for (let n = 3; n < 12; n++) i.rect(n, n, 2, 2, 'c').rect(13 - n + 1, n, 2, 2, 'c'); return i; })();
all['fx.coin'] = I(6, 6).rect(1, 0, 4, 6, 'y').rect(0, 1, 6, 4, 'y').rect(2, 1, 2, 4, 'yl');
all['fx.heart'] = I(7, 6).rect(0, 1, 7, 2, 'rl').rect(1, 0, 2, 1, 'rl').rect(4, 0, 2, 1, 'rl').rect(1, 3, 5, 1, 'rl').rect(2, 4, 3, 1, 'r').px(3, 5, 'r');
all['fx.anger'] = I(7, 7).rect(2, 0, 1, 3, 'r').rect(0, 2, 3, 1, 'r').rect(4, 0, 1, 3, 'r').rect(4, 2, 3, 1, 'r').rect(2, 4, 1, 3, 'r').rect(0, 4, 3, 1, 'r').rect(4, 4, 1, 3, 'r').rect(4, 4, 3, 1, 'r');
all['fx.star'] = I(5, 5).rect(2, 0, 1, 5, 'yl').rect(0, 2, 5, 1, 'yl').px(2, 2, '#ffffff');
all['fx.smoke'] = I(6, 6).rect(1, 0, 4, 6, '#ffffff').rect(0, 1, 6, 4, '#ffffff');
all['fx.drop'] = I(1, 7).rect(0, 0, 1, 7, 'bl').rect(0, 5, 1, 2, 'mh');
all['fx.flake'] = I(3, 3).rect(1, 0, 1, 3, '#ffffff').rect(0, 1, 3, 1, '#ffffff');
// Iconos: 16x16
all['icon.research'] = I(16, 16).rect(6, 1, 4, 5, 'mh').rect(5, 1, 6, 1, 'k').rect(5, 6, 6, 2, 'mh').rect(3, 8, 10, 6, 'bl').rect(2, 11, 12, 4, 'bl').rect(5, 10, 2, 2, 'mh').rect(9, 12, 2, 2, 'mh');
all['icon.office'] = I(16, 16).block(1, 5, 14, 9, 'w', 'wl', 'wd').rect(6, 3, 4, 2, 'k').rect(2, 9, 12, 1, 'yl').rect(7, 8, 2, 3, 'y');
all['icon.energy'] = I(16, 16).rect(8, 1, 3, 5, 'yl').rect(5, 5, 6, 3, 'yl').rect(6, 8, 5, 2, 'y').rect(5, 10, 3, 5, 'y');
all['icon.auto'] = I(16, 16).oval(8, 8, 6, 6, 'mh').oval(8, 8, 3, 3, 'k').rect(7, 0, 2, 3, 'mh').rect(7, 13, 2, 3, 'mh').rect(0, 7, 3, 2, 'mh').rect(13, 7, 3, 2, 'mh');
all['icon.coin'] = I(16, 16).oval(8, 8, 6, 6, 'k').oval(8, 8, 5, 5, 'y').oval(8, 8, 3, 3, 'yl').rect(8, 6, 1, 5, 'w');
all['icon.clock'] = I(16, 16).oval(8, 8, 6, 6, 'k').oval(8, 8, 5, 5, 'c').rect(8, 5, 1, 4, 'k').rect(8, 8, 3, 1, 'r');
all['icon.star'] = I(16, 16).rect(7, 1, 2, 3, 'yl').rect(6, 4, 4, 2, 'yl').rect(1, 6, 14, 2, 'yl').rect(3, 8, 10, 2, 'y').rect(4, 10, 8, 2, 'y').rect(3, 12, 4, 2, 'y').rect(9, 12, 4, 2, 'y');
all['icon.people'] = I(16, 16).oval(8, 4, 3, 3, 's').rect(6, 1, 5, 2, 'br').rect(3, 9, 11, 6, 'gl').rect(4, 8, 9, 1, 'gl');
all['icon.pause'] = I(16, 16).rect(4, 3, 3, 10, 'c').rect(9, 3, 3, 10, 'c');
all['icon.menu'] = I(16, 16).rect(2, 3, 12, 2, 'c').rect(2, 7, 12, 2, 'c').rect(2, 11, 12, 2, 'c');
all['icon.orders'] = I(16, 16).block(3, 1, 10, 14, 'c', '#ffffff', 'wh').rect(5, 4, 6, 1, 'm').rect(5, 7, 6, 1, 'm').rect(5, 10, 4, 1, 'm');
all['icon.build'] = I(16, 16).rect(7, 6, 3, 9, 'wl').rect(3, 2, 11, 4, 'ml').rect(3, 2, 11, 1, 'mh').rect(2, 3, 1, 4, 'ml');
all['icon.stock'] = I(16, 16).block(2, 3, 12, 11, 'wl', 'wh', 'w').rect(7, 3, 2, 10, 'yl').rect(3, 7, 10, 1, 'wd');
all['icon.stats'] = I(16, 16).rect(2, 9, 3, 5, 'bl').rect(7, 5, 3, 9, 'gl').rect(12, 2, 3, 12, 'y').rect(1, 14, 15, 1, 'c');
all['icon.tab_menu'] = I(16, 16).block(2, 1, 12, 14, 'r', 'rl', 'wd').rect(4, 3, 8, 10, 'c').rect(5, 5, 6, 1, 'k').rect(5, 8, 6, 1, 'm').rect(5, 10, 4, 1, 'm');
all['icon.staff'] = I(16, 16).oval(8, 4, 3, 3, 's').rect(5, 0, 7, 2, 'k').rect(3, 9, 11, 6, '#ffffff').rect(7, 9, 3, 2, 'r');
all['icon.local'] = I(16, 16).rect(2, 7, 12, 8, 'wh').rect(1, 5, 14, 2, 'r').rect(3, 3, 10, 2, 'rl').rect(6, 9, 4, 6, 'wd');
all['icon.level'] = I(16, 16).rect(7, 1, 2, 2, 'gl').rect(5, 3, 6, 2, 'gl').rect(3, 5, 10, 2, 'gl').rect(6, 7, 4, 7, 'g');
all['icon.box'] = I(16, 16).block(1, 3, 14, 12, 'wl', 'wh', 'w').rect(7, 3, 2, 11, 'yl').rect(2, 7, 12, 1, 'w');
all['icon.dirt'] = I(16, 16).oval(5, 10, 3, 2, 'g').oval(10, 7, 3, 2, 'w').rect(11, 11, 3, 2, 'ml').px(4, 5, 'gl').px(13, 4, 'wh').px(7, 13, 'wh');
// Se ve a propósito: avisa de que falta un dibujo
all['missing'] = I(32, 32).rect(0, 0, 32, 32, '#ff00ff').rect(0, 0, 16, 16, 'k').rect(16, 16, 16, 16, 'k');
// Panel de interfaz (9 cortes de 4 px): en blanco y gris, el color lo pone TF.theme
all['ui.box'] = I(16, 16).rect(0, 0, 16, 16, '#606060').rect(1, 1, 14, 14, '#ffffff').rect(1, 14, 14, 1, '#b0b0b0').rect(14, 1, 1, 14, '#d0d0d0');
// Fondo del menú, montado con los mismos dibujos
all['bg.menu'] = (() => {
  const i = I(640, 360).rect(0, 0, 640, 360, '#241c33');
  for (let x = 0; x < 640; x += 32) { for (let y = 288; y < 360; y += 32) i.put(all[(x / 32 + y / 32) % 2 ? 'tile.floor_a' : 'tile.floor_b'], x, y); i.put(all['tile.wall'], x, 256); }
  for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < 640; x += 32) i.rect(x + 1, y + 1, 30, 14, '#2b2340');
  [[24, 'placeable.jukebox'], [64, 'placeable.plant'], [112, 'placeable.fridge'], [480, 'placeable.beer_tap'], [512, 'placeable.counter'], [544, 'placeable.coffee_machine'], [576, 'placeable.mixing_station']].forEach(([x, id]) => i.put(all[id], x, 276));
  i.put(all['placeable.table_two'], 40, 318).put(all['placeable.table_two'], 500, 322);
  i.put(all['customer.regular.idle'], 40, 310).put(all['customer.tourist.idle'], 104, 310).put(all['customer.office.idle'], 564, 314);
  [[48, 100], [576, 100]].forEach(([x, y]) => i.rect(x + 7, 0, 2, y, 'k').oval(x + 8, y + 6, 14, 8, 'k').oval(x + 8, y + 5, 12, 6, 'y').oval(x + 8, y + 9, 8, 3, 'yl'));
  return i;
})();

fs.mkdirSync(OUT, { recursive: true });
let made = 0;
Object.keys(all).forEach((id) => {
  const file = path.join(OUT, id + '.png');
  if (fs.existsSync(file) && process.argv.indexOf('--force') < 0) return;
  fs.writeFileSync(file, all[id].png());
  made++;
});
console.log(made + ' placeholders creados, ' + (Object.keys(all).length - made) + ' ya existían.');
