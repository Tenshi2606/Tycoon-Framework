// Dibujo e interfaz en modo inmediato: cada fotograma se vuelve a pedir todo y lo que no se pide desaparece.
// Usa cuatro objetos globales del proyecto: TF_Art (Sprite), TF_Box (panel de 9 cortes), TF_Text (texto) y TF_Input (campo para escribir).
// Asset Registry: el id de un asset es el nombre de una animación de TF_Art. Para cambiar un dibujo, se cambia esa animación.
(function () {
  'use strict';
  const TF = gdjs.TF;
  TF.theme = {
    panel: '43;36;56', panelLight: '66;55;84', button: '92;74;110', hover: '125;98;140', off: '58;52;68',
    accent: '232;163;61', good: '94;168;92', bad: '201;76;76', text: '244;234;216', dim: '170;156;178', dark: '24;20;32',
  };

  // Se crean aquí para que view.js, camera.js, venue.js y los paneles se puedan cargar en cualquier orden.
  TF.view = {}; TF.camera = {}; TF.venue = {};
  // Un panel lateral nuevo es un archivo con TF.panel(id, { icon, needs, draw(ctx, x, y) }) y su texto "ui.tab.<id>".
  // needs: módulos que tienen que estar activos para que aparezca.
  TF.panels = {};
  TF.panel = (id, def) => { TF.panels[id] = def; };

  TF.createUI = function (scene) {
    const T = TF.theme;
    const pools = { TF_Box: [], TF_Text: [] }, used = { TF_Box: 0, TF_Text: 0 }, sprites = {}, inputs = {};
    let z = 0, frame = 0;
    const next = function (name) {
      const list = pools[name], i = used[name]++;
      if (!list[i]) { list[i] = scene.createObject(name); list[i].tf = {}; }
      list[i].hide(false);
      list[i].setZOrder(++z);
      return list[i];
    };
    // Solo toca el motor cuando el valor cambia (rehacer un texto es caro).
    const set = function (o, method, a, b) {
      const v = a + '|' + b;
      if (o.tf[method] !== v) { o.tf[method] = v; o[method](a, b); }
    };

    const ui = {
      width: 0, height: 0, mouseX: 0, mouseY: 0, clicked: false, wheel: 0,
      down: false, pressed: false, // botón izquierdo: mantenido; recién pulsado
      right: false, rightReleased: false, // botón derecho o central
      enabled: true, // false: se dibuja, pero no responde (hay un diálogo delante)
      over: false, // el ratón está sobre algún panel
      begin() {
        const game = scene.getGame(), input = game.getInputManager();
        z = 0; frame++; used.TF_Box = 0; used.TF_Text = 0;
        ui.width = game.getGameResolutionWidth(); ui.height = game.getGameResolutionHeight();
        ui.mouseX = input.getCursorX(); ui.mouseY = input.getCursorY();
        ui.clicked = input.isMouseButtonReleased(0);
        const down = input.isMouseButtonPressed(0);
        ui.pressed = down && !ui.down;
        ui.down = down;
        ui.right = input.isMouseButtonPressed(1) || input.isMouseButtonPressed(2);
        ui.rightReleased = input.isMouseButtonReleased(1);
        ui.wheel = Math.sign(input.getMouseWheelDelta());
        ui.over = false; ui.enabled = true; ui.hint = '';
      },
      end() {
        if (ui.hint) {
          const lines = ui.hint.split('\n'), w = Math.min(300, Math.max(...lines.map((l) => l.length)) * 8 + 20), h = lines.reduce((n, l) => n + Math.ceil((l.length * 8) / 280 || 1), 0) * 16 + 14;
          const x = Math.max(4, Math.min(ui.width - w - 4, ui.mouseX + 16)), y = ui.mouseY + 20 + h > ui.height ? ui.mouseY - h - 6 : ui.mouseY + 20;
          ui.box(x, y, w, h, T.dark, 240);
          ui.text(ui.hint, x + 10, y + 7, { size: 13, width: w - 12 });
        }
        Object.keys(pools).forEach((n) => { for (let i = used[n]; i < pools[n].length; i++) pools[n][i].hide(true); });
        Object.keys(sprites).forEach((k) => { if (sprites[k].tf.frame !== frame) { sprites[k].deleteFromScene(); delete sprites[k]; } });
        Object.keys(inputs).forEach((k) => { if (inputs[k].tf.frame !== frame) { inputs[k].deleteFromScene(); delete inputs[k]; } });
      },
      key: (code) => scene.getGame().getInputManager().wasKeyReleased(code),
      held: (code) => scene.getGame().getInputManager().isKeyPressed(code),
      inside: (x, y, w, h) => ui.mouseX >= x && ui.mouseX < x + w && ui.mouseY >= y && ui.mouseY < y + h,

      box(x, y, w, h, color, opacity) {
        const o = next('TF_Box');
        o.setPosition(x, y);
        set(o, 'setSize', Math.max(1, w), Math.max(1, h));
        set(o, 'setColor', color);
        set(o, 'setOpacity', opacity === undefined ? 255 : opacity);
      },
      panel(x, y, w, h) { if (ui.inside(x, y, w, h)) ui.over = true; ui.box(x, y, w, h, T.panel); },
      // opts: size, color, width (ancho para ajustar o alinear), align
      text(str, x, y, opts) {
        const p = opts || {}, o = next('TF_Text');
        set(o, 'setCharacterSize', p.size || 16);
        set(o, 'setColor', p.color || T.text);
        set(o, 'setTextAlignment', p.align || 'left');
        set(o, 'setWrapping', !!p.width);
        if (p.width) set(o, 'setWrappingWidth', p.width);
        set(o, 'setText', String(str));
        o.setPosition(x, y);
      },
      // key: identifica el dibujo entre fotogramas para no reiniciar su animación. x, y = esquina superior izquierda.
      sprite(key, asset, x, y, opts) {
        const p = opts || {};
        let o = sprites[key];
        if (!o) { o = sprites[key] = scene.createObject('TF_Art'); o.tf = {}; }
        o.tf.frame = frame;
        if (o.tf.asset !== asset) {
          o.tf.asset = asset;
          o.setAnimationName(asset);
          if (o.getAnimationName() !== asset) {
            TF.log.once('warn', 'Assets', 'Falta la animación "' + asset + '" en TF_Art');
            o.setAnimationName('missing');
          }
          delete o.tf.setScale;
        }
        set(o, 'setScale', p.scale || 1);
        set(o, 'flipX', !!p.flip);
        set(o, 'setOpacity', p.opacity === undefined ? 255 : p.opacity);
        set(o, 'setColor', p.color || '255;255;255');
        o.setPosition(x, y);
        o.setZOrder(++z);
      },
      // Texto de ayuda junto al ratón
      tip(text) { ui.hint = text; },
      // Campo para escribir. Devuelve lo escrito; value solo se usa al aparecer.
      input(key, x, y, w, h, value, max) {
        let o = inputs[key];
        if (!o) { o = inputs[key] = scene.createObject('TF_Input'); o.tf = {}; o.setString(value || ''); o.setMaxLength(max || 24); }
        o.tf.frame = frame;
        o.setPosition(x, y);
        set(o, 'setSize', w, h);
        o.setZOrder(++z);
        return o.getString();
      },
      // Devuelve true el fotograma en que se pulsa. opts: tip (ayuda al pasar por encima), icon, disabled, color, size, stacked (icono encima del texto)
      button(id, x, y, w, h, label, opts) {
        const p = opts || {}, hot = ui.enabled && ui.inside(x, y, w, h);
        if (ui.inside(x, y, w, h)) ui.over = true;
        ui.box(x, y, w, h, p.disabled ? T.off : hot ? T.hover : p.color || T.button);
        const size = p.size || 16, scale = 2;
        if (p.icon && !p.stacked) ui.sprite('icon:' + id, p.icon, label ? x + 8 : x + (w - 16 * scale) / 2, y + (h - 16 * scale) / 2, { scale, opacity: p.disabled ? 110 : 255 });
        if (p.stacked) {
          ui.sprite('icon:' + id, p.icon, x + (w - 16 * scale) / 2, y + 6, { scale });
          ui.text(label, x, y + h - size - 7, { size, width: w, align: 'center' });
        }
        const left = p.icon ? 44 : 4;
        if (label && !p.stacked) ui.text(label, x + left, y + (h - size) / 2 + 1, { size, width: w - left - 4, align: p.icon ? 'left' : 'center', color: p.disabled ? T.dim : T.text });
        if (hot && p.tip) ui.hint = p.tip;
        if (!hot || !ui.clicked) return false;
        ui.clicked = false;
        if (p.disabled) { TF.audio.play(scene, 'ui.denied'); return false; }
        TF.audio.play(scene, p.sound || 'ui.click');
        return true;
      },
      bar(x, y, w, h, fraction, color) {
        ui.box(x, y, w, h, T.dark);
        if (fraction > 0) ui.box(x + 1, y + 1, (w - 2) * Math.min(1, fraction), h - 2, color);
      },
    };
    return ui;
  };
})();
