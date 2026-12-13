const BRUSH_PALETTES = {
  "Pastel FireDex": ["#7dffa3", "#72c8ff", "#ff9f9b", "#ffe17d", "#c8a8ff", "#ffb976", "#9ff0e0", "#ffa8d8", "#eef6ff", "#ffffff", "#9fb3cf", "#566a8a"],
  "Tierra": ["#3b2a1e", "#5a3d2b", "#7a5538", "#9b7248", "#c29a62", "#e0c28a", "#4d6b34", "#6e8f46", "#98b05a", "#c9d484", "#2f3e5c", "#4d6a96"],
  "Piel y ropa": ["#f2c9a0", "#e5b283", "#c98f64", "#9c6a45", "#6e4630", "#f4f4f4", "#d6dbe3", "#8da2c4", "#4a5f8a", "#2e3b5c", "#1d2438", "#0e1220"],
  "Ne\xF3n": ["#ff2d75", "#ff6a2a", "#ffd60a", "#32ff7e", "#18dcff", "#4d6bff", "#b14dff", "#ffffff", "#14161f", "#2a2f45", "#5b6384", "#a7b0d0"]
};
let curPalette = "Pastel FireDex";
let stroke = null;
let hsv = [20, 0.7, 1];
function setColor(hex, push) {
  PT.color = hex;
  const [r, g, b] = hexRgb(hex);
  hsv = rgb2hsv(r, g, b);
  if (push) {
    PT.recent = [hex, ...PT.recent.filter((c) => c !== hex)].slice(0, 12);
  }
  updateColorUI();
  renderTools();
}
function updateColorUI() {
  const sv = $("#hsvBox");
  if (!sv) return;
  drawHsvBox();
  const k = $("#hsvKnob");
  k.style.left = hsv[1] * 100 + "%";
  k.style.top = (1 - hsv[2]) * 100 + "%";
  $("#hueKnob").style.left = hsv[0] / 360 * 100 + "%";
  const hx = $("#hexIn");
  if (hx && document.activeElement !== hx) hx.value = PT.color;
  const sw = $("#curSw");
  if (sw) sw.style.background = PT.color;
}
function drawHsvBox() {
  const c = $("#hsvCv");
  if (!c) return;
  const w = c.width = c.clientWidth || 200, h = c.height = c.clientHeight || 132, x = c.getContext("2d");
  x.fillStyle = "hsl(" + hsv[0] + ",100%,50%)";
  x.fillRect(0, 0, w, h);
  let g = x.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, "#fff");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "#000");
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
}
function bindHsv() {
  const box = $("#hsvBox"), hue = $("#hueBar");
  const dragger = (el, fn) => {
    let on = false;
    el.addEventListener("pointerdown", (e) => {
      on = true;
      el.setPointerCapture(e.pointerId);
      fn(e);
      e.preventDefault();
    });
    el.addEventListener("pointermove", (e) => {
      if (on) fn(e);
    });
    const end = () => {
      if (on) {
        on = false;
        setColor(PT.color, true);
      }
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  };
  dragger(box, (e) => {
    const r = box.getBoundingClientRect();
    hsv[1] = clamp((e.clientX - r.left) / r.width, 0, 1);
    hsv[2] = 1 - clamp((e.clientY - r.top) / r.height, 0, 1);
    const [R, G, B] = hsv2rgb(...hsv);
    PT.color = rgbHex(R, G, B);
    updateColorUI();
    renderTools();
  });
  dragger(hue, (e) => {
    const r = hue.getBoundingClientRect();
    hsv[0] = clamp((e.clientX - r.left) / r.width, 0, 1) * 359.99;
    const [R, G, B] = hsv2rgb(...hsv);
    PT.color = rgbHex(R, G, B);
    updateColorUI();
    renderTools();
  });
}
function renderPaint() {
  const b = $("#paintBody");
  if (!b) return;
  if (S.mode !== "paint" && !isTouchUI()) return;
  const t = curTexObj();
  let h = '<div class="sec"><h4>Color</h4><div class="hsv" id="hsvBox"><canvas id="hsvCv"></canvas><i id="hsvKnob"></i></div><div class="hue" id="hueBar"><i id="hueKnob"></i></div><div class="row"><label class="sw" id="curSw" style="background:' + PT.color + '" title="Elegir color"><input type="color" id="nativeColor" value="' + PT.color + '"></label><input class="txt" id="hexIn" value="' + PT.color + '" maxlength="7" aria-label="Color hexadecimal" style="font-family:var(--mono)"><button class="btn sm" data-p="swap" title="Usar color de la cara seleccionada">' + icon("picker", "sm") + '</button></div><div class="row"><select class="sel" id="palSel">' + Object.keys(BRUSH_PALETTES).map((k) => "<option" + (k === curPalette ? " selected" : "") + ">" + k + "</option>").join("") + '</select></div><div class="pal">' + BRUSH_PALETTES[curPalette].map((c) => '<button data-c="' + c + '" style="background:' + c + '" class="' + (c.toLowerCase() === PT.color.toLowerCase() ? "cur" : "") + '" aria-label="' + c + '"></button>').join("") + "</div>" + (PT.recent.length ? '<div class="hint" style="margin:8px 0 4px">Recientes</div><div class="pal">' + PT.recent.map((c) => '<button data-c="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>').join("") + "</div>" : "") + "</div>";
  h += '<div class="sec"><h4>Pincel</h4><div class="row"><span class="lbl">Tama\xF1o</span><input type="range" min="1" max="24" value="' + PT.size + '" id="brSize"><span class="kbd" id="brSizeV">' + PT.size + '</span></div><div class="row"><span class="lbl">Opacidad</span><input type="range" min="5" max="100" value="' + PT.opacity + '" id="brOp"><span class="kbd" id="brOpV">' + PT.opacity + '</span></div><div class="row wrap"><button class="chip' + (PT.shape === "square" ? " on" : "") + '" data-p="shape:square">Cuadrado</button><button class="chip' + (PT.shape === "round" ? " on" : "") + '" data-p="shape:round">Redondo</button></div><div class="row wrap"><span class="lbl">Relleno</span><button class="chip' + (PT.fillMode === "contiguous" ? " on" : "") + '" data-p="fill:contiguous">Contiguo</button><button class="chip' + (PT.fillMode === "face" ? " on" : "") + '" data-p="fill:face">Cara UV</button><button class="chip' + (PT.fillMode === "all" ? " on" : "") + '" data-p="fill:all">Capa</button></div><div class="row"><label class="row" style="margin:0;gap:6px"><input type="checkbox" id="brFilled" ' + (PT.filled ? "checked" : "") + ">Formas rellenas (rect. / elipse)</label></div></div>";
  h += '<div class="sec"><h4>Texturas</h4>' + S.textures.map((x) => '<div class="tex' + (t && x.id === t.id ? " on" : "") + '" data-tex="' + x.id + '"><canvas width="42" height="42" data-thumb="' + x.id + '"></canvas><div class="tn"><b>' + esc(x.name) + "</b><span>" + x.w + "\xD7" + x.h + " \xB7 " + x.layers.length + " capas</span></div></div>").join("") + '<div class="row wrap"><button class="btn sm pri" data-p="newTex">' + icon("plus", "sm") + 'Nueva</button><button class="btn sm" data-p="impTex">' + icon("upload", "sm") + 'Importar PNG</button><button class="btn sm" data-p="resTex">Tama\xF1o\u2026</button><button class="btn sm" data-p="renTex">' + icon("rename", "sm") + '</button><button class="btn sm danger" data-p="delTex">' + icon("trash", "sm") + '</button></div><div class="row wrap"><button class="btn sm" data-p="bakeAll">' + icon("palette", "sm") + 'Colores \u2192 textura</button><button class="btn sm" data-p="autoUV">' + icon("wand", "sm") + "Auto UV</button></div></div>";
  if (t) {
    h += '<div class="sec"><h4>Capas</h4>' + t.layers.slice().reverse().map((l) => '<div class="ly' + (l.id === S.curLayer ? " on" : "") + '" data-ly="' + l.id + '"><button data-lb="vis" aria-label="Visible">' + icon(l.visible ? "eye" : "eyeoff", "sm") + '</button><span class="ln">' + esc(l.name) + '</span><span class="kbd">' + Math.round(l.opacity * 100) + "%</span></div>").join("") + '<div class="row wrap" style="margin-top:6px"><button class="btn sm pri" data-p="addLy">' + icon("plus", "sm") + 'Capa</button><button class="btn sm" data-p="lyUp" title="Subir">' + icon("up", "sm") + '</button><button class="btn sm" data-p="lyDown" title="Bajar">' + icon("down", "sm") + '</button><button class="btn sm" data-p="lyMerge" title="Fusionar con la de abajo">' + icon("merge", "sm") + '</button><button class="btn sm" data-p="lyRen" title="Renombrar">' + icon("rename", "sm") + '</button><button class="btn sm danger" data-p="lyDel" title="Borrar capa">' + icon("trash", "sm") + '</button></div><div class="row"><span class="lbl">Opacidad</span><input type="range" min="0" max="100" id="lyOp" value="' + Math.round((curLayerObj() || { opacity: 1 }).opacity * 100) + '"></div></div>';
    h += '<div class="sec"><h4>Efectos sobre la capa</h4><div class="row wrap"><button class="btn sm" data-fx="fliph">' + icon("fliph", "sm") + 'Voltear H</button><button class="btn sm" data-fx="flipv">' + icon("flipv", "sm") + 'Voltear V</button><button class="btn sm" data-fx="rot90">' + icon("rot90", "sm") + 'Girar 90\xB0</button><button class="btn sm" data-fx="invert">' + icon("invert", "sm") + 'Invertir</button><button class="btn sm" data-fx="gray">Grises</button><button class="btn sm" data-fx="light">M\xE1s claro</button><button class="btn sm" data-fx="dark">M\xE1s oscuro</button><button class="btn sm" data-fx="noise">' + icon("noise", "sm") + 'Ruido</button><button class="btn sm" data-fx="outline">Contorno</button><button class="btn sm danger" data-fx="clear">Vaciar</button></div></div>';
  }
  b.innerHTML = h;
  bindHsv();
  updateColorUI();
  updateTexThumbs();
}
function updateTexThumbs() {
  $$("canvas[data-thumb]").forEach((c) => {
    const t = texById(c.dataset.thumb);
    if (!t) return;
    const x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    x.clearRect(0, 0, 42, 42);
    const s = Math.min(42 / t.w, 42 / t.h);
    x.drawImage(t.comp, 0, 0, t.w * s, t.h * s);
  });
}
function initPaintPanel() {
  const b = $("#paintBody");
  b.addEventListener("click", (e) => {
    const c = e.target.closest("[data-c]");
    if (c) {
      setColor(c.dataset.c, true);
      renderPaint();
      return;
    }
    const tx = e.target.closest("[data-tex]");
    if (tx && !e.target.closest("button")) {
      S.curTex = tx.dataset.tex;
      const t = curTexObj();
      S.curLayer = t.layers[t.layers.length - 1].id;
      renderPaint();
      drawUV();
      renderProps();
      return;
    }
    const ly = e.target.closest("[data-ly]");
    if (ly) {
      const t = curTexObj(), l = t.layers.find((q) => q.id === ly.dataset.ly);
      if (e.target.closest("[data-lb=vis]")) {
        l.visible = !l.visible;
        compose(t);
        commit();
      }
      S.curLayer = l.id;
      renderPaint();
      drawUV();
      return;
    }
    const fx = e.target.closest("[data-fx]");
    if (fx) {
      applyFx(fx.dataset.fx);
      return;
    }
    const p = e.target.closest("[data-p]");
    if (!p) return;
    const [k, v] = p.dataset.p.split(":");
    switch (k) {
      case "shape":
        PT.shape = v;
        renderPaint();
        break;
      case "fill":
        PT.fillMode = v;
        renderPaint();
        break;
      case "swap": {
        const id = S.sel[S.sel.length - 1], el = S.elements[id];
        if (el) setColor(el.faces[S.face].color, true);
        renderPaint();
        break;
      }
      case "newTex":
        dlgNewTexture();
        break;
      case "impTex":
        importPngDialog();
        break;
      case "resTex":
        dlgResizeTexture();
        break;
      case "renTex": {
        const t = curTexObj();
        if (!t) break;
        const n = prompt2("Nombre de la textura", t.name, (v2) => {
          t.name = v2;
          commit();
          renderPaint();
          renderProps();
          drawUV();
        });
        break;
      }
      case "delTex":
        delTexture();
        break;
      case "bakeAll":
        bakeAll();
        break;
      case "autoUV":
        autoUVAll();
        break;
      case "addLy": {
        const t = curTexObj();
        if (!t) break;
        const l = addLayer(t);
        S.curLayer = l.id;
        commit();
        renderPaint();
        break;
      }
      case "lyUp":
        moveLayer(1);
        break;
      case "lyDown":
        moveLayer(-1);
        break;
      case "lyMerge":
        mergeDown();
        break;
      case "lyRen": {
        const l = curLayerObj();
        if (l) prompt2("Nombre de la capa", l.name, (v2) => {
          l.name = v2;
          commit();
          renderPaint();
        });
        break;
      }
      case "lyDel":
        delLayer();
        break;
    }
  });
  b.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "brSize") {
      PT.size = +t.value;
      $("#brSizeV").textContent = t.value;
    } else if (t.id === "brOp") {
      PT.opacity = +t.value;
      $("#brOpV").textContent = t.value;
    } else if (t.id === "hexIn") {
      if (/^#[0-9a-f]{6}$/i.test(t.value)) setColor(t.value.toLowerCase(), false);
    } else if (t.id === "nativeColor") {
      setColor(t.value, false);
    } else if (t.id === "lyOp") {
      const l = curLayerObj(), tx = curTexObj();
      if (l) {
        l.opacity = +t.value / 100;
        compose(tx);
        drawUV();
        invalidate();
      }
    }
  });
  b.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "palSel") {
      curPalette = t.value;
      renderPaint();
    } else if (t.id === "brFilled") PT.filled = t.checked;
    else if (t.id === "hexIn" || t.id === "nativeColor") setColor(PT.color, true), renderPaint();
    else if (t.id === "lyOp") commit();
  });
}
function prompt2(title, val, cb) {
  openModal(title, '<input class="txt" id="pmIn" value="' + esc(val) + '" maxlength="40">', '<button class="btn ghost" data-close>Cancelar</button><button class="btn pri" id="pmOk">Aceptar</button>');
  const i = $("#pmIn");
  i.focus();
  i.select();
  const ok = () => {
    if (i.value.trim()) {
      cb(i.value.trim());
      closeModal();
    }
  };
  $("#pmOk").onclick = ok;
  i.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") ok();
  });
}
function dlgNewTexture() {
  openModal("Nueva textura", '<div class="row"><span class="lbl">Nombre</span><input class="txt" id="ntName" value="textura' + (S.textures.length + 1) + '"></div><div class="row"><span class="lbl">Tama\xF1o</span><select class="sel" id="ntSize"><option>16</option><option>32</option><option selected>64</option><option>128</option><option>256</option><option>512</option></select></div><div class="row"><span class="lbl">Ancho</span><input class="txt" type="number" id="ntW" min="1" max="1024" placeholder="(opcional)"><span class="lbl">Alto</span><input class="txt" type="number" id="ntH" min="1" max="1024" placeholder="(opcional)"></div><div class="hint">Si pones ancho y alto, se usan en lugar del tama\xF1o cuadrado.</div>', '<button class="btn ghost" data-close>Cancelar</button><button class="btn pri" id="ntOk">Crear</button>');
  $("#ntOk").onclick = () => {
    const s = +$("#ntSize").value, w = +$("#ntW").value || s, h = +$("#ntH").value || s;
    const t = makeTexture($("#ntName").value || "textura", clamp(w, 1, 1024), clamp(h, 1, 1024));
    S.textures.push(t);
    S.curTex = t.id;
    S.curLayer = t.layers[0].id;
    commit();
    closeModal();
    refreshAll();
    toast("Textura creada");
  };
}
function dlgResizeTexture() {
  const t = curTexObj();
  if (!t) return;
  openModal("Tama\xF1o de la textura", '<div class="row"><span class="lbl">Ancho</span><input class="txt" type="number" id="rsW" value="' + t.w + '" min="1" max="1024"><span class="lbl">Alto</span><input class="txt" type="number" id="rsH" value="' + t.h + '" min="1" max="1024"></div><div class="hint">Los p\xEDxeles se conservan desde la esquina superior izquierda. Las coordenadas UV de los cubos no cambian.</div>', '<button class="btn ghost" data-close>Cancelar</button><button class="btn pri" id="rsOk">Cambiar</button>');
  $("#rsOk").onclick = () => {
    resizeTexture(t, +$("#rsW").value || t.w, +$("#rsH").value || t.h);
    commit();
    closeModal();
    refreshAll();
  };
}
function delTexture() {
  const t = curTexObj();
  if (!t) return;
  S.textures = S.textures.filter((x) => x !== t);
  for (const id in S.elements) DIRS.forEach((d) => {
    if (S.elements[id].faces[d].tex === t.id) S.elements[id].faces[d].tex = null;
  });
  S.curTex = S.textures[0] ? S.textures[0].id : null;
  clearMats();
  rebuildScene();
  commit();
  refreshAll();
  toast("Textura eliminada");
}
function moveLayer(dir) {
  const t = curTexObj();
  if (!t) return;
  const i = t.layers.findIndex((l) => l.id === S.curLayer), j = i + dir;
  if (i < 0 || j < 0 || j >= t.layers.length) return;
  [t.layers[i], t.layers[j]] = [t.layers[j], t.layers[i]];
  compose(t);
  commit();
  renderPaint();
}
function mergeDown() {
  const t = curTexObj();
  if (!t) return;
  const i = t.layers.findIndex((l) => l.id === S.curLayer);
  if (i <= 0) {
    toast("No hay capa debajo");
    return;
  }
  const a = t.layers[i], b = t.layers[i - 1];
  compound(() => {
    pixelHistory(b.canvas, () => {
      const x = b.canvas.getContext("2d");
      x.globalAlpha = a.opacity;
      x.drawImage(a.canvas, 0, 0);
      x.globalAlpha = 1;
    });
    t.layers.splice(i, 1);
    S.curLayer = b.id;
    commit();
  });
  compose(t);
  renderPaint();
}
function delLayer() {
  const t = curTexObj();
  if (!t) return;
  if (t.layers.length < 2) {
    toast("Debe quedar al menos una capa");
    return;
  }
  t.layers = t.layers.filter((l) => l.id !== S.curLayer);
  S.curLayer = t.layers[t.layers.length - 1].id;
  compose(t);
  commit();
  renderPaint();
  drawUV();
}
function bakeAll() {
  const tex = ensureTexture(), ids = S.sel.length ? S.sel.flatMap((i) => S.elements[i] ? [i] : cubesUnder(i)) : Object.keys(S.elements);
  if (!ids.length) {
    toast("No hay cubos");
    return;
  }
  compound(() => {
    pixelHistory(tex.layers[0].canvas, () => {
      ids.forEach((i) => assignTexture(S.elements[i], tex));
    });
    rebuildScene();
    commit();
  });
  refreshAll();
  toast("Colores de " + ids.length + " cubos pasados a \xAB" + tex.name + "\xBB");
}
function autoUVAll() {
  const tex = ensureTexture();
  const els = Object.values(S.elements).filter((e) => e.boxUv);
  if (!els.length) {
    toast("No hay cubos con UV de caja");
    return;
  }
  compound(() => {
    els.forEach((e) => {
      DIRS.forEach((d) => e.faces[d].tex = null);
    });
    els.forEach((e) => {
      e.uvOffset = [0, 0];
    });
    const l0 = tex.layers[0].canvas;
    pixelHistory(l0, () => {
      tex.layers.forEach((l) => l.canvas.getContext("2d").clearRect(0, 0, tex.w, tex.h));
      els.forEach((e) => {
        allocUV(e, tex);
        DIRS.forEach((d) => e.faces[d].tex = tex.id);
        syncBox(e);
        const ctx = tex.layers[0].canvas.getContext("2d");
        DIRS.forEach((d) => {
          const f = e.faces[d];
          const [x1, y1, x2, y2] = f.uv;
          paintRect(ctx, Math.round(Math.min(x1, x2)), Math.round(Math.min(y1, y2)), Math.round(Math.abs(x2 - x1)), Math.round(Math.abs(y2 - y1)), f.color);
        });
      });
    });
    rebuildScene();
    commit();
  });
  texDirty(tex);
  refreshAll();
  toast("UV reacomodados \xB7 se reiniciaron las capas de \xAB" + tex.name + "\xBB");
}
function applyFx(fx) {
  const t = curTexObj(), l = curLayerObj();
  if (!t || !l) return;
  const cv = l.canvas, ctx = cv.getContext("2d"), w = cv.width, h = cv.height;
  pixelHistory(cv, () => {
    if (fx === "clear") {
      ctx.clearRect(0, 0, w, h);
    } else if (fx === "fliph" || fx === "flipv") {
      const tmp = newCanvas(w, h);
      tmp.getContext("2d").drawImage(cv, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      if (fx === "fliph") {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      } else {
        ctx.translate(0, h);
        ctx.scale(1, -1);
      }
      ctx.drawImage(tmp, 0, 0);
      ctx.restore();
    } else if (fx === "rot90") {
      const tmp = newCanvas(w, h);
      tmp.getContext("2d").drawImage(cv, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(tmp, -w / 2, -h / 2);
      ctx.restore();
    } else {
      const im = ctx.getImageData(0, 0, w, h), d = im.data;
      if (fx === "outline") {
        const src = new Uint8ClampedArray(d);
        const [r, g, b] = hexRgb(PT.color);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (src[i + 3] > 0) continue;
          let n = false;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            if (src[(yy * w + xx) * 4 + 3] > 0) {
              n = true;
              break;
            }
          }
          if (n) {
            d[i] = r;
            d[i + 1] = g;
            d[i + 2] = b;
            d[i + 3] = 255;
          }
        }
      } else for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        if (fx === "invert") {
          d[i] = 255 - d[i];
          d[i + 1] = 255 - d[i + 1];
          d[i + 2] = 255 - d[i + 2];
        } else if (fx === "gray") {
          const v = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
          d[i] = d[i + 1] = d[i + 2] = v;
        } else if (fx === "light") {
          d[i] = Math.min(255, d[i] * 1.15 + 8);
          d[i + 1] = Math.min(255, d[i + 1] * 1.15 + 8);
          d[i + 2] = Math.min(255, d[i + 2] * 1.15 + 8);
        } else if (fx === "dark") {
          d[i] *= 0.85;
          d[i + 1] *= 0.85;
          d[i + 2] *= 0.85;
        } else if (fx === "noise") {
          const n = (Math.random() - 0.5) * 36;
          d[i] = clamp(d[i] + n, 0, 255);
          d[i + 1] = clamp(d[i + 1] + n, 0, 255);
          d[i + 2] = clamp(d[i + 2] + n, 0, 255);
        }
      }
      ctx.putImageData(im, 0, 0);
    }
  });
  texDirty(t);
  scheduleSave();
}
function paintTool3D() {
  return ["brush", "eraser", "fill", "picker"].includes(PT.tool);
}
function strokeBegin(tex, layer) {
  const cv = layer.canvas, x = cv.getContext("2d");
  stroke = { tex, layer, cv, x, before: x.getImageData(0, 0, cv.width, cv.height), mask: new Set(), last: null, key: null };
}
function plot(x, y, erase) {
  const s = stroke, ctx = s.x, n = PT.size, w = s.cv.width, h = s.cv.height, r = n / 2;
  const put = (px, py) => {
    if (px < 0 || py < 0 || px >= w || py >= h) return;
    const k = py * w + px;
    if (s.mask.has(k)) return;
    s.mask.add(k);
    ctx.fillRect(px, py, 1, 1);
  };
  ctx.save();
  ctx.globalAlpha = PT.opacity / 100;
  if (erase) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
  } else ctx.fillStyle = PT.color;
  const x0 = x - Math.floor(n / 2), y0 = y - Math.floor(n / 2);
  for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) {
    if (PT.shape === "round" && n > 2) {
      const dx = xx + 0.5 - r, dy = yy + 0.5 - r;
      if (dx * dx + dy * dy > r * r) continue;
    }
    put(x0 + xx, y0 + yy);
  }
  ctx.restore();
}
function plotLine(x0, y0, x1, y1, erase) {
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy, guard = 0;
  for (; ; ) {
    plot(x0, y0, erase);
    if (x0 === x1 && y0 === y1 || guard++ > 4096) break;
    const e2 = 2 * e;
    if (e2 >= dy) {
      e += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      e += dx;
      y0 += sy;
    }
  }
}
function strokeEnd() {
  const s = stroke;
  if (!s) return;
  stroke = null;
  const after = s.x.getImageData(0, 0, s.cv.width, s.cv.height), before = s.before, cv = s.cv;
  pushEntry({ undo: () => putPx(cv, before), redo: () => putPx(cv, after) });
  if (PT.tool !== "eraser" && PT.tool !== "picker") {
    PT.recent = [PT.color, ...PT.recent.filter((c) => c !== PT.color)].slice(0, 12);
  }
  texDirty(s.tex);
  scheduleSave();
}
function floodFill(cv, x, y, rect) {
  const w = cv.width, h = cv.height, ctx = cv.getContext("2d"), im = ctx.getImageData(0, 0, w, h), d = im.data;
  const [r, g, b] = hexRgb(PT.color), a = Math.round(PT.opacity / 100 * 255);
  const set = (i) => {
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
    d[i + 3] = a;
  };
  if (PT.fillMode === "all") {
    for (let i = 0; i < d.length; i += 4) set(i);
  } else if (PT.fillMode === "face" && rect) {
    const [x1, y1, x2, y2] = rect;
    for (let yy = Math.max(0, Math.min(y1, y2)); yy < Math.min(h, Math.max(y1, y2)); yy++) for (let xx = Math.max(0, Math.min(x1, x2)); xx < Math.min(w, Math.max(x1, x2)); xx++) set((yy * w + xx) * 4);
  } else {
    const idx = (xx, yy) => (yy * w + xx) * 4, i0 = idx(x, y), tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3];
    if (tr === r && tg === g && tb === b && ta === a) return;
    const match = (i) => d[i] === tr && d[i + 1] === tg && d[i + 2] === tb && d[i + 3] === ta;
    const st = [[x, y]];
    while (st.length) {
      const [px, py] = st.pop();
      let lx = px;
      while (lx >= 0 && match(idx(lx, py))) lx--;
      lx++;
      let up = false, dn = false;
      for (let xx = lx; xx < w && match(idx(xx, py)); xx++) {
        set(idx(xx, py));
        if (py > 0) {
          const m = match(idx(xx, py - 1));
          if (m && !up) {
            st.push([xx, py - 1]);
            up = true;
          } else if (!m) up = false;
        }
        if (py < h - 1) {
          const m = match(idx(xx, py + 1));
          if (m && !dn) {
            st.push([xx, py + 1]);
            dn = true;
          } else if (!m) dn = false;
        }
      }
    }
  }
  ctx.putImageData(im, 0, 0);
}
function pickColorAt(tex, x, y) {
  if (x < 0 || y < 0 || x >= tex.w || y >= tex.h) return;
  const d = tex.comp.getContext("2d").getImageData(x, y, 1, 1).data;
  if (!d[3]) {
    toast("P\xEDxel transparente");
    return;
  }
  setColor(rgbHex(d[0], d[1], d[2]), true);
  renderPaint();
}
function faceAtUV(texId, x, y) {
  const order = [...S.sel.filter((i) => S.elements[i]), ...Object.keys(S.elements)];
  for (const id of order) {
    const el = S.elements[id];
    for (const d of DIRS) {
      const f = el.faces[d];
      if (f.tex !== texId || f.enabled === false) continue;
      const [x1, y1, x2, y2] = f.uv;
      if (x >= Math.min(x1, x2) && x < Math.max(x1, x2) && y >= Math.min(y1, y2) && y < Math.max(y1, y2)) return { id, dir: d, rect: [Math.round(Math.min(x1, x2)), Math.round(Math.min(y1, y2)), Math.round(Math.max(x1, x2)), Math.round(Math.max(y1, y2))] };
    }
  }
  return null;
}
function paint3DStart(pk) {
  const el = pk.el;
  let texId = el.faces[pk.dir].tex;
  let tex = texId && texById(texId);
  if (!tex) {
    tex = ensureTexture();
    if (PT.tool === "picker") {
      const f = el.faces[pk.dir];
      setColor(f.color, true);
      renderPaint();
      return;
    }
    compound(() => {
      pixelHistory(tex.layers[0].canvas, () => assignTexture(el, tex));
      rebuildScene();
      commit();
    });
    toast("Textura \xAB" + tex.name + "\xBB aplicada al cubo");
    refreshAll();
    pk = pickAt(lastPaintPt.x, lastPaintPt.y) || pk;
  }
  if (S.curTex !== tex.id) {
    S.curTex = tex.id;
    S.curLayer = tex.layers[tex.layers.length - 1].id;
    renderPaint();
  }
  const layer = curLayerObj();
  if (PT.tool === "picker") {
    const uv = pk.hit.uv;
    pickColorAt(tex, Math.floor(uv.x * tex.w), Math.floor((1 - uv.y) * tex.h));
    return;
  }
  strokeBegin(tex, layer);
  paintHit(pk, true);
}
function hitPixel(pk, tex) {
  const uv = pk.hit.uv;
  return [clamp(Math.floor(uv.x * tex.w), 0, tex.w - 1), clamp(Math.floor((1 - uv.y) * tex.h), 0, tex.h - 1)];
}
function paintHit(pk, first) {
  const s = stroke;
  if (!s) return;
  const tex = s.tex, f = pk.el.faces[pk.dir];
  if (f.tex !== tex.id) return;
  const [x, y] = hitPixel(pk, tex);
  if (PT.tool === "fill") {
    if (first) {
      const r = PT.fillMode === "face" ? f.uv.map(Math.round) : null;
      floodFill(s.cv, x, y, r);
      texDirty(tex);
    }
    return;
  }
  const key = pk.id + pk.dir, erase = PT.tool === "eraser";
  if (s.last && s.key === key) plotLine(s.last[0], s.last[1], x, y, erase);
  else plot(x, y, erase);
  s.last = [x, y];
  s.key = key;
  texDirty(tex);
}
function paintMove3D(ev) {
  if (!stroke || PT.tool === "fill") return;
  const a = lastPaintPt, b = { x: ev.clientX, y: ev.clientY }, dist = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.max(1, Math.ceil(dist / 3));
  for (let i = 1; i <= steps; i++) {
    const px = a.x + (b.x - a.x) * i / steps, py = a.y + (b.y - a.y) * i / steps;
    const pk = pickAt(px, py);
    if (pk) paintHit(pk, false);
    else if (stroke) {
      stroke.last = null;
    }
  }
  lastPaintPt = b;
}
function paint3DEnd() {
  if (stroke) strokeEnd();
}
const UV = { zoom: 8, ox: 0, oy: 0, fitted: false, ptrs: new Map(), act: null, gest: null };
function uvCanvas() {
  return $("#uvc");
}
function uvResize() {
  const c = uvCanvas(), w = c.clientWidth, h = c.clientHeight;
  if (!w || !h) return false;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  return true;
}
function uvFit() {
  const t = curTexObj(), c = uvCanvas();
  if (!c.clientWidth) return;
  if (!t) {
    UV.zoom = 8;
    return;
  }
  UV.zoom = Math.max(1, Math.min((c.clientWidth - 24) / t.w, (c.clientHeight - 24) / t.h));
  UV.ox = (c.clientWidth - t.w * UV.zoom) / 2;
  UV.oy = (c.clientHeight - t.h * UV.zoom) / 2;
  UV.fitted = true;
  drawUV();
}
const uvToTex = (px, py) => [(px - UV.ox) / UV.zoom, (py - UV.oy) / UV.zoom];
function drawUV() {
  const c = uvCanvas();
  if (!c || !c.offsetParent) return;
  if (!uvResize()) return;
  if (!UV.fitted && c.clientWidth) {
    uvFit();
    return;
  }
  const x = c.getContext("2d"), dpr = c.width / c.clientWidth;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, c.clientWidth, c.clientHeight);
  const t = curTexObj(), cs = getComputedStyle(document.documentElement);
  if (!t) {
    x.fillStyle = cs.getPropertyValue("--fg3");
    x.font = "500 13px Inter,sans-serif";
    x.textAlign = "center";
    x.fillText("Sin textura todav\xEDa", c.clientWidth / 2, c.clientHeight / 2 - 8);
    x.fillText("Pinta algo o pulsa \xABNueva\xBB en Pintura", c.clientWidth / 2, c.clientHeight / 2 + 12);
    return;
  }
  const z = UV.zoom, ox = UV.ox, oy = UV.oy, W = t.w * z, Hh = t.h * z;
  const sq = Math.max(6, Math.min(z * 2, 16));
  x.save();
  x.beginPath();
  x.rect(ox, oy, W, Hh);
  x.clip();
  for (let yy = 0; yy < Hh; yy += sq) for (let xx = 0; xx < W; xx += sq) {
    x.fillStyle = xx / sq + yy / sq & 1 ? "#7f8a9e33" : "#7f8a9e1a";
    x.fillRect(ox + xx, oy + yy, sq, sq);
  }
  x.restore();
  x.imageSmoothingEnabled = false;
  x.drawImage(t.comp, ox, oy, W, Hh);
  if (S.set.uvGrid && z >= 8) {
    x.strokeStyle = "rgba(127,138,158,.28)";
    x.lineWidth = 1;
    x.beginPath();
    for (let i = 0; i <= t.w; i++) {
      const px = Math.round(ox + i * z) + 0.5;
      x.moveTo(px, oy);
      x.lineTo(px, oy + Hh);
    }
    for (let j = 0; j <= t.h; j++) {
      const py = Math.round(oy + j * z) + 0.5;
      x.moveTo(ox, py);
      x.lineTo(ox + W, py);
    }
    x.stroke();
  }
  x.strokeStyle = cs.getPropertyValue("--bd2");
  x.lineWidth = 1.5;
  x.strokeRect(ox, oy, W, Hh);
  const selEls = S.sel.flatMap((i) => S.elements[i] ? [i] : cubesUnder(i));
  const draw = (id, strong) => {
    const el = S.elements[id];
    if (!el) return;
    DIRS.forEach((d) => {
      const f = el.faces[d];
      if (f.tex !== t.id || f.enabled === false) return;
      const [x1, y1, x2, y2] = f.uv;
      const rx = ox + Math.min(x1, x2) * z, ry = oy + Math.min(y1, y2) * z, rw = Math.abs(x2 - x1) * z, rh = Math.abs(y2 - y1) * z;
      x.lineWidth = strong ? S.mode === "edit" && id === S.sel[S.sel.length - 1] && d === S.face ? 3 : 1.5 : 1;
      x.strokeStyle = strong ? f.color : "rgba(160,175,200,.35)";
      x.setLineDash(strong ? [] : [3, 3]);
      x.strokeRect(rx + 0.5, ry + 0.5, rw, rh);
      x.setLineDash([]);
      if (strong && S.mode === "edit" && rw > 14 && rh > 14) {
        x.fillStyle = "rgba(8,12,20,.55)";
        x.font = "600 10px JetBrains Mono,monospace";
        x.textAlign = "left";
        x.fillText(DIRLBL[d], rx + 4, ry + 12);
      }
    });
  };
  if (S.mode === "edit") {
    Object.keys(S.elements).forEach((id) => {
      if (!selEls.includes(id)) draw(id, false);
    });
  }
  selEls.forEach((id) => draw(id, true));
}
function uvEvents() {
  const c = uvCanvas(), P = UV.ptrs;
  const pos = (e) => {
    const r = c.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  c.addEventListener("wheel", (e) => {
    e.preventDefault();
    const p = pos(e), f = Math.exp(-e.deltaY * 15e-4), nz = clamp(UV.zoom * f, 1, 80);
    UV.ox = p.x - (p.x - UV.ox) * nz / UV.zoom;
    UV.oy = p.y - (p.y - UV.oy) * nz / UV.zoom;
    UV.zoom = nz;
    drawUV();
  }, { passive: false });
  c.addEventListener("contextmenu", (e) => e.preventDefault());
  c.addEventListener("pointerdown", (e) => {
    c.setPointerCapture(e.pointerId);
    P.set(e.pointerId, pos(e));
    if (P.size === 2) {
      uvCancel();
      const [a, b] = [...P.values()];
      UV.gest = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      return;
    }
    if (P.size > 2) return;
    const p = pos(e), t = curTexObj();
    if (e.button === 1 || e.button === 2 || e.button === 0 && e.shiftKey && e.pointerType === "mouse") {
      UV.act = { type: "pan", x: p.x, y: p.y };
      return;
    }
    if (S.mode === "paint") {
      if (!t) {
        ensureTexture();
        refreshAll();
        return;
      }
      const layer = curLayerObj(), [tx, ty] = uvToTex(p.x, p.y), px = Math.floor(tx), py = Math.floor(ty);
      if (PT.tool === "picker") {
        pickColorAt(t, px, py);
        UV.act = { type: "none" };
        return;
      }
      if (PT.tool === "fill") {
        if (px < 0 || py < 0 || px >= t.w || py >= t.h) return;
        strokeBegin(t, layer);
        const fa = PT.fillMode === "face" ? faceAtUV(t.id, px + 0.5, py + 0.5) : null;
        floodFill(layer.canvas, px, py, fa ? fa.rect : null);
        strokeEnd();
        return;
      }
      if (["line", "rect", "ellipse"].includes(PT.tool)) {
        strokeBegin(t, layer);
        UV.act = { type: "shape", sx: px, sy: py };
        uvShape(px, py);
        return;
      }
      strokeBegin(t, layer);
      UV.act = { type: "brush" };
      stroke.last = null;
      uvBrush(px, py);
      return;
    }
    if (t) {
      const [tx, ty] = uvToTex(p.x, p.y), hit = uvHit(t, tx, ty);
      if (hit) {
        S.face = hit.dir;
        if (!S.sel.includes(hit.id)) selectIds([hit.id]);
        else {
          renderProps();
          drawUV();
        }
        const el = S.elements[hit.id];
        if (el.boxUv) UV.act = { type: "box", id: hit.id, sx: tx, sy: ty, o: el.uvOffset.slice(), moved: false };
        else {
          const f = el.faces[hit.dir];
          UV.act = { type: "face", id: hit.id, dir: hit.dir, sx: tx, sy: ty, uv: f.uv.slice(), moved: false };
        }
        return;
      }
    }
    UV.act = { type: "pan", x: p.x, y: p.y };
  });
  c.addEventListener("pointermove", (e) => {
    if (!P.has(e.pointerId)) return;
    const p = pos(e), old = P.get(e.pointerId);
    P.set(e.pointerId, p);
    if (P.size === 2 && UV.gest) {
      const [a2, b] = [...P.values()], d = Math.hypot(a2.x - b.x, a2.y - b.y) || 1, mx = (a2.x + b.x) / 2, my = (a2.y + b.y) / 2, nz = clamp(UV.zoom * d / UV.gest.d, 1, 80);
      UV.ox = mx - (UV.gest.mx - UV.ox) * nz / UV.zoom;
      UV.oy = my - (UV.gest.my - UV.oy) * nz / UV.zoom;
      UV.zoom = nz;
      UV.gest.d = d;
      UV.gest.mx = mx;
      UV.gest.my = my;
      drawUV();
      return;
    }
    const a = UV.act;
    if (!a) return;
    const t = curTexObj();
    if (a.type === "pan") {
      UV.ox += p.x - old.x;
      UV.oy += p.y - old.y;
      drawUV();
    } else if (a.type === "brush") {
      const [tx, ty] = uvToTex(p.x, p.y);
      uvBrush(Math.floor(tx), Math.floor(ty));
    } else if (a.type === "shape") {
      const [tx, ty] = uvToTex(p.x, p.y);
      uvShape(Math.floor(tx), Math.floor(ty));
    } else if (a.type === "box") {
      const [tx, ty] = uvToTex(p.x, p.y), el = S.elements[a.id];
      const nu = [Math.round(a.o[0] + tx - a.sx), Math.round(a.o[1] + ty - a.sy)];
      if (nu[0] !== el.uvOffset[0] || nu[1] !== el.uvOffset[1]) {
        el.uvOffset = nu;
        a.moved = true;
        syncBox(el);
        refreshCube(a.id);
        drawUV();
        syncPropsLive();
      }
    } else if (a.type === "face") {
      const [tx, ty] = uvToTex(p.x, p.y), el = S.elements[a.id], f = el.faces[a.dir], dx = Math.round(tx - a.sx), dy = Math.round(ty - a.sy);
      const nu = [a.uv[0] + dx, a.uv[1] + dy, a.uv[2] + dx, a.uv[3] + dy];
      if (nu[0] !== f.uv[0] || nu[1] !== f.uv[1]) {
        f.uv = nu;
        a.moved = true;
        refreshCube(a.id);
        drawUV();
        renderProps();
      }
    }
  });
  const up = (e) => {
    if (!P.delete(e.pointerId)) return;
    if (P.size < 2) UV.gest = null;
    const a = UV.act;
    if (P.size === 0) {
      UV.act = null;
      if (a && (a.type === "brush" || a.type === "shape") && stroke) strokeEnd();
      if (a && (a.type === "box" || a.type === "face") && a.moved) {
        commit();
        renderProps();
      }
    }
  };
  c.addEventListener("pointerup", up);
  c.addEventListener("pointercancel", up);
  $("#uvZoomOut").addEventListener("click", () => {
    const t = curTexObj();
    UV.zoom = clamp(UV.zoom / 1.4, 1, 80);
    drawUV();
  });
  $("#uvFit").addEventListener("click", uvFit);
  $("#uvGrid").addEventListener("click", () => {
    S.set.uvGrid = !S.set.uvGrid;
    $("#uvGrid").classList.toggle("on", S.set.uvGrid);
    drawUV();
  });
  $("#uvTex").addEventListener("change", (e) => {
    S.curTex = e.target.value;
    const t = curTexObj();
    if (t) S.curLayer = t.layers[t.layers.length - 1].id;
    UV.fitted = false;
    refreshAll();
  });
  $("#uvAuto").addEventListener("click", autoUVAll);
  $("#uvBake").addEventListener("click", bakeAll);
  new ResizeObserver(() => drawUV()).observe($("#uvwrap"));
}
function uvCancel() {
  if (stroke) {
    strokeEnd();
  }
  UV.act = null;
}
function uvHit(t, x, y) {
  const sel = S.sel.flatMap((i) => S.elements[i] ? [i] : cubesUnder(i)), order = [...sel, ...Object.keys(S.elements).filter((i) => !sel.includes(i))];
  for (const id of order) {
    const el = S.elements[id];
    if (el.boxUv && elTex(el) === t.id) {
      const [fw, fh] = footprint(el), u = el.uvOffset;
      if (x >= u[0] && x < u[0] + fw && y >= u[1] && y < u[1] + fh) {
        const fa = faceAtUV(t.id, x, y);
        return fa && fa.id === id ? fa : { id, dir: S.face };
      }
    } else for (const d of DIRS) {
      const f = el.faces[d];
      if (f.tex !== t.id) continue;
      const [x1, y1, x2, y2] = f.uv;
      if (x >= Math.min(x1, x2) && x < Math.max(x1, x2) && y >= Math.min(y1, y2) && y < Math.max(y1, y2)) return { id, dir: d };
    }
  }
  return null;
}
function uvBrush(px, py) {
  const s = stroke;
  if (!s) return;
  const erase = PT.tool === "eraser";
  if (s.last) plotLine(s.last[0], s.last[1], px, py, erase);
  else plot(px, py, erase);
  s.last = [px, py];
  texDirty(s.tex);
}
function uvShape(px, py) {
  const s = stroke, a = UV.act;
  if (!s || !a) return;
  s.x.putImageData(s.before, 0, 0);
  s.mask = new Set();
  const x0 = a.sx, y0 = a.sy, x1 = px, y1 = py;
  if (PT.tool === "line") plotLine(x0, y0, x1, y1, false);
  else if (PT.tool === "rect") {
    const l = Math.min(x0, x1), r = Math.max(x0, x1), t = Math.min(y0, y1), b = Math.max(y0, y1);
    if (PT.filled) {
      for (let y = t; y <= b; y++) plotLine(l, y, r, y, false);
    } else {
      plotLine(l, t, r, t, false);
      plotLine(l, b, r, b, false);
      plotLine(l, t, l, b, false);
      plotLine(r, t, r, b, false);
    }
  } else {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2;
    if (PT.filled) {
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
        const dx = rx ? (x - cx) / (rx + 0.5) : 0, dy = ry ? (y - cy) / (ry + 0.5) : 0;
        if (dx * dx + dy * dy <= 1) plot(x, y, false);
      }
    } else {
      const n = Math.max(16, Math.ceil((rx + ry) * 6));
      let lx = null, ly = null;
      for (let i = 0; i <= n; i++) {
        const ang = i / n * Math.PI * 2, x = Math.round(cx + Math.cos(ang) * rx), y = Math.round(cy + Math.sin(ang) * ry);
        if (lx !== null) plotLine(lx, ly, x, y, false);
        lx = x;
        ly = y;
      }
    }
  }
  texDirty(s.tex);
}
function refreshUVSelect() {
  const s = $("#uvTex");
  if (!s) return;
  s.innerHTML = S.textures.length ? S.textures.map((t) => '<option value="' + t.id + '"' + (t.id === S.curTex ? " selected" : "") + ">" + esc(t.name) + " (" + t.w + "\xD7" + t.h + ")</option>").join("") : "<option>Sin textura</option>";
  $("#uvGrid").classList.toggle("on", S.set.uvGrid);
}
const _drawUV = drawUV;
