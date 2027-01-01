// Luz del local: oscurece según la hora y el tiempo, y cada mueble con "light" alumbra con su color. Las reglas están en modules/lighting.js.
// Es un lienzo pequeño que se estira sobre el local y multiplica los colores: barato también en un móvil. Se quita en Opciones.
(function () {
  'use strict';
  const TF = gdjs.TF, K = TF.camera, CELL = 8; // píxeles de pantalla por punto del lienzo
  let canvas = null, texture = null; // se comparten entre partidas
  const css = (color, k) => 'rgb(' + color.map((v) => Math.round(Math.min(255, v * k))).join(',') + ')';
  const prepare = (w, h) => {
    if (canvas && canvas.width === w && canvas.height === h) return;
    if (texture) texture.destroy(true);
    canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    texture = PIXI.Texture.from(canvas, { scaleMode: PIXI.SCALE_MODES.LINEAR });
  };
  // Lo oscuro nunca llega a negro: hay que poder ver el local.
  const bright = (level) => 0.38 + 0.62 * Math.min(1, level);

  TF.lights = {
    draw(ctx) {
      const { ui, s, rt, dt } = ctx, app = rt.app;
      if (!app.isActive('Lighting') || !rt.settings.lights || typeof PIXI === 'undefined') { if (s.light) s.light.visible = false; return; }
      const v = K.view(ui), sky = app.query('Lighting.Sky'), g = CELL, w = Math.ceil(v.w / g), h = Math.ceil(v.h / g), z = s.cam.zoom;
      prepare(w, h);
      const c = canvas.getContext('2d'), at = (x, y) => { const [px, py] = K.toScreen(s.cam, ui, x, y); return [(px - v.x) / g, (py - v.y) / g]; }, unit = (32 * z) / g;
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = css(sky.color, bright(app.query('Lighting.Base', true)));
      c.fillRect(0, 0, w, h);
      // Dentro hay luz propia, más cálida; la pared de arriba cuenta como interior.
      c.fillStyle = css([255, 240, 222], bright(app.query('Lighting.Base', false)));
      app.query('World.Rects').forEach(([rx, ry, rw, rh]) => {
        if (app.isActive('Expansion') && app.query('Expansion.Outdoor', [rx, ry])) return;
        const [px, py] = at(rx, ry - 1), edge = 0.32 * unit; // también los muros
        c.fillRect(px - edge, py, rw * unit + edge * 2, (rh + 1) * unit + edge);
      });
      c.globalCompositeOperation = 'lighter';
      const shine = (px, py, r, color) => {
        if (px + r < 0 || py + r < 0 || px - r > w || py - r > h) return;
        const glow = c.createRadialGradient(px, py, 0, px, py, r);
        glow.addColorStop(0, 'rgba(' + color + ',0.75)');
        glow.addColorStop(0.5, 'rgba(' + color + ',0.3)');
        glow.addColorStop(1, 'rgba(' + color + ',0)');
        c.fillStyle = glow;
        c.fillRect(px - r, py - r, r * 2, r * 2);
      };
      // Farolas y ventanas del barrio (scenery.js)
      (s.glows || []).forEach(([x, y, r]) => { const [px, py] = at(x, y); shine(px, py, r * unit, '255,205,130'); });
      s.lightTime = (s.lightTime || 0) + (app.paused ? 0 : dt);
      app.query('Lighting.Sources').forEach((o) => {
        const [px, py] = at(o.x, o.y), r = o.radius * unit * (1 + 0.03 * Math.sin(s.lightTime * 5 + o.id)), color = o.color.split(';').join(',');
        shine(px, py, r, color);
      });
      texture.baseTexture.update();
      if (!s.light) { s.light = new PIXI.Sprite(texture); s.light.blendMode = PIXI.BLEND_MODES.MULTIPLY; }
      if (s.light.texture !== texture) s.light.texture = texture;
      s.light.visible = true;
      s.light.position.set(v.x, v.y);
      s.light.scale.set(g);
      ui.native(s.light);
    },
  };
})();
