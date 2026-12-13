(function() {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const hex = (r, g, b) => "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  const TOOLS = [
    ["pencil", "Pencil"],
    ["eraser", "Eraser"],
    ["fill", "Fill"],
    ["pick", "Pick color"],
    ["line", "Line"],
    ["rect", "Rectangle"],
    ["light", "Lighten"],
    ["dark", "Darken"],
    ["replace", "Replace color"]
  ];
  const FACE_COL = { north: "#4da3ff", south: "#ff6b6b", east: "#ffd24d", west: "#6bdc7a", up: "#c58bff", down: "#ff9f5a" };
  function rgb2hsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    if (s === 0) {
      const v = Math.round(l * 255);
      return [v, v, v];
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
  }
  function create(host, opt) {
    opt = opt || {};
    const S = { w: 64, h: 64, zoom: 8, tool: "pencil", color: "#e34a4a", alpha: 1, size: 1, mirror: false, grid: true, uv: true, rects: [], sel: null, hist: [], redo: [], tol: 12, down: false, start: null, last: null, base: null, palTimer: 0 };
    const work = document.createElement("canvas");
    work.width = S.w;
    work.height = S.h;
    const wctx = work.getContext("2d", { willReadFrequently: true });
    wctx.imageSmoothingEnabled = false;
    host.innerHTML = `<div class="mp">
<div class="mp-bar" id="mpTools">${TOOLS.map((t) => `<button class="mp-b${t[0] === "pencil" ? " on" : ""}" data-tool="${t[0]}" title="${t[1]}">${t[1]}</button>`).join("")}</div>
<div class="mp-main">
<div class="mp-stage" id="mpStage"><canvas id="mpView" class="mp-view"></canvas></div>
<div class="mp-side">
<div class="mp-row"><label>Color</label><input type="color" id="mpColor" value="${S.color}"><input type="text" id="mpHex" value="${S.color}" maxlength="7" spellcheck="false"></div>
<div class="mp-row"><label>Opacity</label><input type="range" id="mpAlpha" min="5" max="100" value="100"><span id="mpAlphaV">100%</span></div>
<div class="mp-row"><label>Brush</label><input type="range" id="mpSize" min="1" max="8" value="1"><span id="mpSizeV">1</span></div>
<div class="mp-row"><label>Tolerance</label><input type="range" id="mpTol" min="0" max="80" value="12"><span id="mpTolV">12</span></div>
<div class="mp-chips">
<button class="mp-b" id="mpMirror">Mirror X</button><button class="mp-b on" id="mpGrid">Grid</button><button class="mp-b on" id="mpUv">UV map</button>
</div>
<div class="mp-chips">
<button class="mp-b" id="mpUndo">Undo</button><button class="mp-b" id="mpRedo">Redo</button><button class="mp-b" id="mpZi">Zoom +</button><button class="mp-b" id="mpZo">Zoom \u2212</button>
</div>
<div class="mp-h">Colors in texture</div>
<div class="mp-pal" id="mpPal"></div>
<div class="mp-h">Adjust</div>
<div class="mp-row"><label>Hue</label><input type="range" id="mpHue" min="-180" max="180" value="0"></div>
<div class="mp-row"><label>Saturation</label><input type="range" id="mpSat" min="-100" max="100" value="0"></div>
<div class="mp-row"><label>Brightness</label><input type="range" id="mpBri" min="-100" max="100" value="0"></div>
<div class="mp-chips"><button class="mp-b" id="mpApplyAdj">Apply</button><button class="mp-b" id="mpFlipH">Flip H</button><button class="mp-b" id="mpFlipV">Flip V</button></div>
<div class="mp-chips"><button class="mp-b" id="mpImport">Import PNG</button><button class="mp-b" id="mpSave">Download PNG</button><button class="mp-b" id="mpTpl">UV template</button><button class="mp-b" id="mpClear">Clear</button></div>
<div class="mp-info" id="mpInfo"></div>
<input type="file" id="mpFile" accept="image/png,image/*" hidden>
</div></div></div>`;
    const q = (s) => host.querySelector(s);
    const view = q("#mpView"), vctx = view.getContext("2d");
    const stage = q("#mpStage");
    const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    function sizeView() {
      view.width = S.w * S.zoom;
      view.height = S.h * S.zoom;
      view.style.width = view.width + "px";
      view.style.height = view.height + "px";
      redraw();
      q("#mpInfo").textContent = S.w + " \xD7 " + S.h + " px \xB7 " + S.zoom + "\xD7";
    }
    function redraw() {
      const z = S.zoom;
      vctx.imageSmoothingEnabled = false;
      vctx.clearRect(0, 0, view.width, view.height);
      const c1 = "#2b2b31", c2 = "#34343b", cs = Math.max(4, Math.min(z, 8));
      for (let y = 0; y < view.height; y += cs) for (let x = 0; x < view.width; x += cs) {
        vctx.fillStyle = x / cs + y / cs & 1 ? c1 : c2;
        vctx.fillRect(x, y, cs, cs);
      }
      vctx.drawImage(work, 0, 0, view.width, view.height);
      if (S.grid && z >= 6) {
        vctx.strokeStyle = "rgba(255,255,255,.08)";
        vctx.lineWidth = 1;
        vctx.beginPath();
        for (let x = 0; x <= S.w; x++) {
          vctx.moveTo(x * z + 0.5, 0);
          vctx.lineTo(x * z + 0.5, view.height);
        }
        for (let y = 0; y <= S.h; y++) {
          vctx.moveTo(0, y * z + 0.5);
          vctx.lineTo(view.width, y * z + 0.5);
        }
        vctx.stroke();
      }
      if (S.uv && S.rects.length) {
        const sx = S.w / (opt.texW || S.w), sy = S.h / (opt.texH || S.h);
        S.rects.forEach((r) => {
          const on = !S.sel || r.bone === S.sel;
          let x = r.x, y = r.y, w = r.w, h = r.h;
          if (w < 0) {
            x += w;
            w = -w;
          }
          if (h < 0) {
            y += h;
            h = -h;
          }
          vctx.strokeStyle = on ? FACE_COL[r.face] || "#fff" : "rgba(255,255,255,.12)";
          vctx.lineWidth = on && S.sel ? 2 : 1;
          if (on && S.sel) {
            vctx.fillStyle = (FACE_COL[r.face] || "#fff") + "33";
            vctx.fillRect(x * sx * z, y * sy * z, w * sx * z, h * sy * z);
          }
          vctx.strokeRect(x * sx * z + 0.5, y * sy * z + 0.5, w * sx * z - 1, h * sy * z - 1);
        });
      }
    }
    function changed(soft) {
      redraw();
      if (opt.onChange) opt.onChange(work, !!soft);
      clearTimeout(S.palTimer);
      S.palTimer = setTimeout(palette, 250);
    }
    function palette() {
      const d = wctx.getImageData(0, 0, S.w, S.h).data, seen = new Map();
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 8) continue;
        const k = hex(d[i], d[i + 1], d[i + 2]);
        seen.set(k, (seen.get(k) || 0) + 1);
      }
      const list = [...seen.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40);
      q("#mpPal").innerHTML = list.map((e) => `<span class="mp-sw" data-c="${e[0]}" style="background:${e[0]}" title="${e[0]}"></span>`).join("");
    }
    function snap() {
      S.hist.push(wctx.getImageData(0, 0, S.w, S.h));
      if (S.hist.length > 40) S.hist.shift();
      S.redo = [];
    }
    function undo() {
      if (!S.hist.length) return;
      S.redo.push(wctx.getImageData(0, 0, S.w, S.h));
      const im = S.hist.pop();
      if (im.width !== S.w || im.height !== S.h) {
        S.w = im.width;
        S.h = im.height;
        work.width = S.w;
        work.height = S.h;
        sizeView();
      }
      wctx.putImageData(im, 0, 0);
      changed();
    }
    function redo() {
      if (!S.redo.length) return;
      S.hist.push(wctx.getImageData(0, 0, S.w, S.h));
      const im = S.redo.pop();
      if (im.width !== S.w || im.height !== S.h) {
        S.w = im.width;
        S.h = im.height;
        work.width = S.w;
        work.height = S.h;
        sizeView();
      }
      wctx.putImageData(im, 0, 0);
      changed();
    }
    function setColor(c) {
      S.color = c;
      q("#mpColor").value = c;
      q("#mpHex").value = c;
    }
    function px(e) {
      const r = view.getBoundingClientRect();
      return [Math.floor((e.clientX - r.left) / (r.width / S.w)), Math.floor((e.clientY - r.top) / (r.height / S.h))];
    }
    const inb = (x, y) => x >= 0 && y >= 0 && x < S.w && y < S.h;
    function stamp(x, y, erase) {
      const s = S.size, o = Math.floor((s - 1) / 2);
      const spots = [[x - o, y - o]];
      if (S.mirror) spots.push([S.w - s - (x - o), y - o]);
      spots.forEach(([sx, sy]) => {
        if (erase) wctx.clearRect(sx, sy, s, s);
        else {
          const c = hexRgb(S.color);
          wctx.fillStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + S.alpha + ")";
          wctx.fillRect(sx, sy, s, s);
        }
      });
    }
    function shade(x, y, k) {
      const spots = [[x, y]];
      if (S.mirror) spots.push([S.w - 1 - x, y]);
      spots.forEach(([sx, sy]) => {
        if (!inb(sx, sy)) return;
        const im = wctx.getImageData(sx, sy, 1, 1), d = im.data;
        if (d[3] < 8) return;
        d[0] = clamp(Math.round(d[0] * k), 0, 255);
        d[1] = clamp(Math.round(d[1] * k), 0, 255);
        d[2] = clamp(Math.round(d[2] * k), 0, 255);
        wctx.putImageData(im, sx, sy);
      });
    }
    function line(x0, y0, x1, y1, fn) {
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx - dy, x = x0, y = y0;
      for (let n = 0; n < 4096; n++) {
        fn(x, y);
        if (x === x1 && y === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) {
          err -= dy;
          x += sx;
        }
        if (e2 < dx) {
          err += dx;
          y += sy;
        }
      }
    }
    function flood(x, y) {
      if (!inb(x, y)) return;
      const im = wctx.getImageData(0, 0, S.w, S.h), d = im.data, c = hexRgb(S.color);
      const idx = (a2, b) => (b * S.w + a2) * 4;
      const t = [d[idx(x, y)], d[idx(x, y) + 1], d[idx(x, y) + 2], d[idx(x, y) + 3]];
      const a = Math.round(S.alpha * 255);
      if (t[0] === c[0] && t[1] === c[1] && t[2] === c[2] && t[3] === a) return;
      const st = [[x, y]], seen = new Uint8Array(S.w * S.h);
      while (st.length) {
        const [px2, py] = st.pop();
        if (!inb(px2, py) || seen[py * S.w + px2]) continue;
        const i = idx(px2, py);
        if (d[i] !== t[0] || d[i + 1] !== t[1] || d[i + 2] !== t[2] || d[i + 3] !== t[3]) continue;
        seen[py * S.w + px2] = 1;
        d[i] = c[0];
        d[i + 1] = c[1];
        d[i + 2] = c[2];
        d[i + 3] = a;
        st.push([px2 + 1, py], [px2 - 1, py], [px2, py + 1], [px2, py - 1]);
      }
      wctx.putImageData(im, 0, 0);
    }
    function replaceAt(x, y) {
      if (!inb(x, y)) return;
      const im = wctx.getImageData(0, 0, S.w, S.h), d = im.data, c = hexRgb(S.color);
      const i0 = (y * S.w + x) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]], tol = S.tol;
      for (let i = 0; i < d.length; i += 4) {
        if (Math.abs(d[i] - t[0]) <= tol && Math.abs(d[i + 1] - t[1]) <= tol && Math.abs(d[i + 2] - t[2]) <= tol && Math.abs(d[i + 3] - t[3]) <= tol) {
          d[i] = c[0];
          d[i + 1] = c[1];
          d[i + 2] = c[2];
          if (t[3] < 8) d[i + 3] = Math.round(S.alpha * 255);
        }
      }
      wctx.putImageData(im, 0, 0);
    }
    function pickAt(x, y) {
      if (!inb(x, y)) return;
      const d = wctx.getImageData(x, y, 1, 1).data;
      if (d[3] < 8) return;
      setColor(hex(d[0], d[1], d[2]));
      q("#mpAlpha").value = Math.max(5, Math.round(d[3] / 2.55));
      S.alpha = d[3] / 255;
      q("#mpAlphaV").textContent = Math.round(S.alpha * 100) + "%";
    }
    function shapePreview(x, y) {
      wctx.putImageData(S.base, 0, 0);
      const [sx, sy] = S.start;
      if (S.tool === "line") line(sx, sy, x, y, (a, b) => stamp(a, b, false));
      else {
        const x0 = Math.min(sx, x), x1 = Math.max(sx, x), y0 = Math.min(sy, y), y1 = Math.max(sy, y);
        for (let a = x0; a <= x1; a++) {
          stamp(a, y0, false);
          stamp(a, y1, false);
        }
        for (let b = y0; b <= y1; b++) {
          stamp(x0, b, false);
          stamp(x1, b, false);
        }
      }
    }
    view.addEventListener("pointerdown", (e) => {
      if (e.button === 1) return;
      view.setPointerCapture(e.pointerId);
      const [x, y] = px(e);
      if (e.altKey && opt.onPickUv) {
        const sx = (opt.texW || S.w) / S.w, sy = (opt.texH || S.h) / S.h;
        const hit = S.rects.find((r) => {
          const rx = Math.min(r.x, r.x + r.w), ry = Math.min(r.y, r.y + r.h);
          return x * sx >= rx && x * sx < rx + Math.abs(r.w) && y * sy >= ry && y * sy < ry + Math.abs(r.h);
        });
        if (hit) {
          opt.onPickUv(hit.bone);
          return;
        }
      }
      S.down = true;
      S.start = [x, y];
      S.last = [x, y];
      const t = S.tool;
      if (t === "pick") {
        pickAt(x, y);
        S.down = false;
        return;
      }
      snap();
      if (t === "fill") {
        flood(x, y);
        S.down = false;
        changed();
        return;
      }
      if (t === "replace") {
        replaceAt(x, y);
        S.down = false;
        changed();
        return;
      }
      if (t === "line" || t === "rect") {
        S.base = wctx.getImageData(0, 0, S.w, S.h);
        shapePreview(x, y);
      } else if (t === "pencil") stamp(x, y, false);
      else if (t === "eraser") stamp(x, y, true);
      else if (t === "light") shade(x, y, 1.12);
      else if (t === "dark") shade(x, y, 0.88);
      changed(true);
    });
    view.addEventListener("pointermove", (e) => {
      if (!S.down) return;
      const [x, y] = px(e), t = S.tool;
      if (t === "line" || t === "rect") shapePreview(x, y);
      else {
        const [lx, ly] = S.last;
        line(lx, ly, x, y, (a, b) => {
          if (t === "pencil") stamp(a, b, false);
          else if (t === "eraser") stamp(a, b, true);
          else if (t === "light") shade(a, b, 1.06);
          else if (t === "dark") shade(a, b, 0.94);
        });
        S.last = [x, y];
      }
      changed(true);
    });
    const end = () => {
      if (!S.down) return;
      S.down = false;
      S.base = null;
      changed();
    };
    view.addEventListener("pointerup", end);
    view.addEventListener("pointercancel", end);
    view.addEventListener("contextmenu", (e) => e.preventDefault());
    stage.addEventListener("wheel", (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      S.zoom = clamp(S.zoom + (e.deltaY < 0 ? 1 : -1), 1, 40);
      sizeView();
    }, { passive: false });
    q("#mpTools").addEventListener("click", (e) => {
      const b = e.target.closest("[data-tool]");
      if (!b) return;
      S.tool = b.dataset.tool;
      host.querySelectorAll("[data-tool]").forEach((x) => x.classList.toggle("on", x === b));
    });
    q("#mpColor").oninput = (e) => setColor(e.target.value);
    q("#mpHex").onchange = (e) => {
      const v = e.target.value.trim();
      if (/^#[0-9a-f]{6}$/i.test(v)) setColor(v.toLowerCase());
      else e.target.value = S.color;
    };
    q("#mpAlpha").oninput = (e) => {
      S.alpha = e.target.value / 100;
      q("#mpAlphaV").textContent = e.target.value + "%";
    };
    q("#mpSize").oninput = (e) => {
      S.size = +e.target.value;
      q("#mpSizeV").textContent = e.target.value;
    };
    q("#mpTol").oninput = (e) => {
      S.tol = +e.target.value;
      q("#mpTolV").textContent = e.target.value;
    };
    q("#mpMirror").onclick = (e) => {
      S.mirror = !S.mirror;
      e.currentTarget.classList.toggle("on", S.mirror);
    };
    q("#mpGrid").onclick = (e) => {
      S.grid = !S.grid;
      e.currentTarget.classList.toggle("on", S.grid);
      redraw();
    };
    q("#mpUv").onclick = (e) => {
      S.uv = !S.uv;
      e.currentTarget.classList.toggle("on", S.uv);
      redraw();
    };
    q("#mpUndo").onclick = undo;
    q("#mpRedo").onclick = redo;
    q("#mpZi").onclick = () => {
      S.zoom = clamp(S.zoom + 2, 1, 40);
      sizeView();
    };
    q("#mpZo").onclick = () => {
      S.zoom = clamp(S.zoom - 2, 1, 40);
      sizeView();
    };
    q("#mpPal").onclick = (e) => {
      if (e.target.dataset.c) setColor(e.target.dataset.c);
    };
    function adjust() {
      const hu = +q("#mpHue").value / 360, sa = +q("#mpSat").value / 100, br = +q("#mpBri").value / 100;
      if (!hu && !sa && !br) return;
      snap();
      const im = wctx.getImageData(0, 0, S.w, S.h), d = im.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 8) continue;
        let [h, s, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]);
        h = (h + hu + 1) % 1;
        s = clamp(s + sa * (sa > 0 ? 1 - s : s), 0, 1);
        l = clamp(l + br * (br > 0 ? 1 - l : l), 0, 1);
        const c = hsl2rgb(h, s, l);
        d[i] = c[0];
        d[i + 1] = c[1];
        d[i + 2] = c[2];
      }
      wctx.putImageData(im, 0, 0);
      ["#mpHue", "#mpSat", "#mpBri"].forEach((k) => {
        q(k).value = 0;
      });
      changed();
    }
    q("#mpApplyAdj").onclick = adjust;
    function flip(h) {
      snap();
      const t = document.createElement("canvas");
      t.width = S.w;
      t.height = S.h;
      t.getContext("2d").drawImage(work, 0, 0);
      wctx.clearRect(0, 0, S.w, S.h);
      wctx.save();
      if (h) {
        wctx.translate(S.w, 0);
        wctx.scale(-1, 1);
      } else {
        wctx.translate(0, S.h);
        wctx.scale(1, -1);
      }
      wctx.drawImage(t, 0, 0);
      wctx.restore();
      changed();
    }
    q("#mpFlipH").onclick = () => flip(true);
    q("#mpFlipV").onclick = () => flip(false);
    q("#mpClear").onclick = () => {
      snap();
      wctx.clearRect(0, 0, S.w, S.h);
      changed();
    };
    q("#mpImport").onclick = () => q("#mpFile").click();
    q("#mpFile").onchange = (e) => {
      const f = e.target.files[0];
      e.target.value = "";
      if (!f) return;
      const im = new Image();
      im.onload = () => {
        snap();
        if (im.width !== S.w || im.height !== S.h) {
          S.w = im.width;
          S.h = im.height;
          work.width = S.w;
          work.height = S.h;
          S.zoom = clamp(Math.floor(512 / Math.max(S.w, S.h)), 2, 16);
          sizeView();
        }
        wctx.clearRect(0, 0, S.w, S.h);
        wctx.drawImage(im, 0, 0);
        URL.revokeObjectURL(im.src);
        changed();
      };
      im.src = URL.createObjectURL(f);
    };
    q("#mpSave").onclick = () => {
      const a = document.createElement("a");
      a.href = work.toDataURL("image/png");
      a.download = (opt.name ? opt.name() : "texture") + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    q("#mpTpl").onclick = () => {
      if (!S.rects.length) return;
      snap();
      const sx = S.w / (opt.texW || S.w), sy = S.h / (opt.texH || S.h);
      S.rects.forEach((r) => {
        let x = r.x, y = r.y, w = r.w, h = r.h;
        if (w < 0) {
          x += w;
          w = -w;
        }
        if (h < 0) {
          y += h;
          h = -h;
        }
        wctx.fillStyle = (FACE_COL[r.face] || "#888") + "aa";
        wctx.fillRect(Math.round(x * sx), Math.round(y * sy), Math.round(w * sx), Math.round(h * sy));
      });
      changed();
    };
    sizeView();
    return {
      get canvas() {
        return work;
      },
      get size() {
        return [S.w, S.h];
      },
      setImage(src) {
        return new Promise((res) => {
          const done = (im) => {
            S.w = im.width || im.naturalWidth || 64;
            S.h = im.height || im.naturalHeight || 64;
            work.width = S.w;
            work.height = S.h;
            wctx.clearRect(0, 0, S.w, S.h);
            wctx.drawImage(im, 0, 0);
            S.hist = [];
            S.redo = [];
            S.zoom = clamp(Math.floor(520 / Math.max(S.w, S.h)), 2, 16);
            sizeView();
            palette();
            res();
          };
          if (!src) {
            S.w = opt.texW || 64;
            S.h = opt.texH || 64;
            work.width = S.w;
            work.height = S.h;
            wctx.clearRect(0, 0, S.w, S.h);
            S.hist = [];
            S.redo = [];
            S.zoom = clamp(Math.floor(520 / Math.max(S.w, S.h)), 2, 16);
            sizeView();
            palette();
            res();
          } else if (typeof src === "string") {
            const im = new Image();
            im.onload = () => done(im);
            im.onerror = () => done({ width: 64, height: 64 });
            im.src = src;
          } else done(src);
        });
      },
      setRects(rects, tw, th) {
        S.rects = rects || [];
        opt.texW = tw || opt.texW;
        opt.texH = th || opt.texH;
        redraw();
      },
      select(name) {
        S.sel = name || null;
        redraw();
      },
      toDataURL() {
        return work.toDataURL("image/png");
      },
      undo,
      redo,
      setOpt(o) {
        Object.assign(opt, o);
        redraw();
      },
      refresh() {
        redraw();
      },
      destroy() {
        clearTimeout(S.palTimer);
        host.innerHTML = "";
      }
    };
  }
  window.FD_MOBS_PAINT = { create, esc };
})();
