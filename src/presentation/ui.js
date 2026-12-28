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

  // Se crean aquí para que view.js, camera.js, venue.js, shell.js, movie.js y los paneles se puedan cargar en cualquier orden.
  TF.view = {}; TF.camera = {}; TF.venue = {}; TF.shell = {}; TF.movie = {};
  // Un panel lateral nuevo es un archivo con TF.panel(id, { icon, needs, draw(ctx, x, y) }) y su texto "ui.tab.<id>".
  // needs: módulos que tienen que estar activos para que aparezca.
  TF.panels = {};
  TF.panel = (id, def) => { TF.panels[id] = def; };

  TF.createUI = function (scene) {
    const T = TF.theme;
    const pools = { TF_Box: [], TF_Text: [] }, used = { TF_Box: 0, TF_Text: 0 }, sprites = {}, inputs = {};
    let z = 0, frame = 0, shape = '', lastTouch = 0;
    // El alto lógico manda: en pantallas pequeñas hay menos sitio y todo se ve más grande. El ancho se adapta a la pantalla.
    // size: 'auto', 'normal' o 'large' (opciones).
    const adapt = function (game, size) {
      const R = gdjs.RuntimeGameRenderer, w = R.getWindowInnerWidth(), h = R.getWindowInnerHeight(), now = w + 'x' + h + size;
      if (now === shape || !w || !h) return;
      shape = now;
      ui.compact = size === 'large' || (size !== 'normal' && Math.min(w, h) < 540);
      ui.portrait = h > w * 1.1 && Math.min(w, h) < 540;
      if (game.getGameResolutionResizeMode() !== 'adaptWidth') game.setGameResolutionResizeMode('adaptWidth');
      const least = ui.compact ? 800 : 1180; // ancho lógico mínimo para que quepa todo
      game.setGameResolutionSize(least, Math.round(Math.max(ui.compact ? 440 : 720, (least * h) / w)));
    };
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
      compact: false, portrait: false, // pantalla pequeña; móvil en vertical
      touch: false, multi: false, pinch: 1, // se juega con el dedo; hay (o ha habido) dos dedos; cuánto se han separado desde el fotograma anterior
      from: [0, 0], hold: 0, // dónde empezó la pulsación y cuántos segundos dura
      begin(dt, size) {
        const game = scene.getGame(), input = game.getInputManager();
        adapt(game, size || 'auto');
        z = 0; frame++; used.TF_Box = 0; used.TF_Text = 0;
        ui.width = Math.floor(game.getGameResolutionWidth()); ui.height = Math.floor(game.getGameResolutionHeight());
        const fingers = input.getAllTouchIdentifiers().filter((id) => id !== 1), x = input.getCursorX(), y = input.getCursorY(); // el 1 es el ratón
        lastTouch = fingers.length ? 0 : lastTouch + dt;
        if (fingers.length) ui.touch = true;
        else if (lastTouch > 0.5 && ui.cursor && (ui.cursor[0] !== x || ui.cursor[1] !== y)) ui.touch = false;
        ui.cursor = [x, y];
        const released = input.isMouseButtonReleased(0), down = input.isMouseButtonPressed(0);
        ui.pressed = (down || released) && !ui.down; // un toque muy corto empieza y acaba en el mismo fotograma
        if (ui.pressed) { ui.from = [x, y]; ui.hold = 0; } else if (down) ui.hold += dt;
        ui.down = down;
        // Con dos dedos no se pulsa nada: se mueve y acerca la cámara.
        ui.pinch = 1;
        if (fingers.length > 1) {
          const [a, b] = fingers.slice(0, 2).map((id) => [input.getTouchX(id), input.getTouchY(id)]), gap = Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]));
          ui.pinch = ui.multi && ui.gap ? gap / ui.gap : 1;
          ui.gap = gap; ui.multi = true;
          ui.mouseX = (a[0] + b[0]) / 2; ui.mouseY = (a[1] + b[1]) / 2;
        } else {
          ui.gap = 0;
          if (!ui.touch || (ui.pressed && !released)) ui.multi = false;
          // Sin dedo en la pantalla no hay nada debajo del ratón. Al levantar uno de los dos dedos, el otro tampoco cuenta.
          const away = ui.multi || (ui.touch && !down && !released);
          ui.mouseX = away ? -9999 : x; ui.mouseY = away ? -9999 : y;
        }
        ui.clicked = released && !ui.multi;
        ui.right = input.isMouseButtonPressed(1) || input.isMouseButtonPressed(2);
        ui.rightReleased = input.isMouseButtonReleased(1);
        ui.wheel = Math.sign(input.getMouseWheelDelta());
        ui.over = false; ui.enabled = true; ui.hint = '';
      },
      end() {
        if (ui.hint) {
          const lines = ui.hint.split('\n'), w = Math.min(300, Math.max(...lines.map((l) => l.length)) * 8 + 20), h = lines.reduce((n, l) => n + Math.ceil((l.length * 8) / 280 || 1), 0) * 16 + 14;
          const x = Math.max(4, Math.min(ui.width - w - 4, ui.mouseX + 16)), y = ui.touch ? Math.max(4, ui.mouseY - h - 34) : ui.mouseY + 20 + h > ui.height ? ui.mouseY - h - 6 : ui.mouseY + 20;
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
      // Texto de ayuda junto al ratón. Con el dedo, al mantenerlo un momento.
      tip(text) { if (!ui.touch || ui.hold > 0.4) ui.hint = text; },
      // ¿Se acaba de pulsar aquí? La pulsación tiene que haber empezado también dentro.
      hit(x, y, w, h) {
        const [fx, fy] = ui.from;
        if (!ui.enabled || !ui.clicked || !ui.inside(x, y, w, h) || fx < x || fy < y || fx >= x + w || fy >= y + h) return false;
        ui.clicked = false;
        return true;
      },
      // Añade un objeto propio de Pixi en el orden de dibujo que toca.
      native(object) {
        if (!object.parent) scene.getLayer('').getRenderer().addRendererObject(object, ++z);
        else object.zIndex = ++z;
      },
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
        if (hot && p.tip) ui.tip(p.tip);
        if (p.tip && ui.touch && ui.hold > 0.6) return false; // era para leer la ayuda
        if (!ui.hit(x, y, w, h)) return false;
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
