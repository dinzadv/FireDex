(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./mobs-core.js"));
  else root.FD_MOBS_VIEW = factory(root.FD_MOBS_CORE);
})(typeof self !== "undefined" ? self : this, function(C) {
  "use strict";
  const D2R = Math.PI / 180;
  const num = (v, d) => typeof v === "number" && isFinite(v) ? v : d;
  function parseModel(text, wantId) {
    let j;
    try {
      j = C.parse(text);
    } catch (e) {
      return null;
    }
    const defs = C.geoDefs(j), ids = Object.keys(defs);
    if (!ids.length) return null;
    const id = wantId && defs[wantId] ? wantId : ids[0];
    const d = defs[id], g = d.obj;
    const desc = g.description || {};
    const tw = num(desc.texture_width, num(g.texturewidth, 64)), th = num(desc.texture_height, num(g.textureheight, 64));
    const bones = [], byName = {};
    const add = (b, src) => {
      if (!b || !b.name) return;
      const bone = { name: b.name, parent: b.parent || null, pivot: Array.isArray(b.pivot) ? b.pivot.map((x) => num(x, 0)) : [0, 0, 0], rotation: Array.isArray(b.rotation) ? b.rotation.map((x) => num(x, 0)) : [0, 0, 0], mirror: !!b.mirror, neverRender: !!b.neverRender, cubes: [] };
      (b.cubes || []).forEach((c) => {
        if (!Array.isArray(c.origin) || !Array.isArray(c.size)) return;
        bone.cubes.push({ origin: c.origin.map((x) => num(x, 0)), size: c.size.map((x) => num(x, 0)), uv: c.uv, pivot: Array.isArray(c.pivot) ? c.pivot.map((x) => num(x, 0)) : [0, 0, 0], rotation: Array.isArray(c.rotation) ? c.rotation.map((x) => num(x, 0)) : null, inflate: num(c.inflate, num(b.inflate, 0)), mirror: c.mirror !== void 0 ? !!c.mirror : !!b.mirror });
      });
      byName[b.name.toLowerCase()] = bone;
      bones.push(bone);
    };
    (g.bones || []).forEach(add);
    bones.forEach((b) => {
      b.parentRef = b.parent ? byName[b.parent.toLowerCase()] || null : null;
    });
    return { id, ids, texW: tw, texH: th, bones, byName, parentId: d.parent };
  }
  function parseModelWithParents(text, wantId, extraTexts) {
    let m = parseModel(text, wantId);
    if (!m || !m.parentId) return m;
    let j;
    try {
      j = C.parse(text);
    } catch (e) {
      return m;
    }
    const defs = C.geoDefs(j);
    const chain = [];
    let cur = m.parentId;
    const seen = new Set();
    while (cur && defs[cur] && !seen.has(cur)) {
      seen.add(cur);
      chain.push(defs[cur]);
      cur = defs[cur].parent;
    }
    chain.forEach((pd) => {
      (pd.obj.bones || []).forEach((b) => {
        if (!b || !b.name || m.byName[b.name.toLowerCase()]) return;
        const sub = parseModel(C.J({ "geometry.x": { texturewidth: m.texW, textureheight: m.texH, bones: [b] } }), "geometry.x");
        if (sub && sub.bones[0]) {
          m.bones.push(sub.bones[0]);
          m.byName[b.name.toLowerCase()] = sub.bones[0];
        }
      });
    });
    m.bones.forEach((b) => {
      b.parentRef = b.parent ? m.byName[b.parent.toLowerCase()] || null : null;
    });
    return m;
  }
  const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  function mul(A, B) {
    const o = new Array(12);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) o[r * 4 + c] = A[r * 4] * B[c] + A[r * 4 + 1] * B[4 + c] + A[r * 4 + 2] * B[8 + c];
      o[r * 4 + 3] = A[r * 4] * B[3] + A[r * 4 + 1] * B[7] + A[r * 4 + 2] * B[11] + A[r * 4 + 3];
    }
    return o;
  }
  const trans = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
  const scl = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
  function rot(rx, ry, rz) {
    const ax = -rx * D2R, ay = -ry * D2R, az = rz * D2R;
    const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    const X = [1, 0, 0, 0, 0, cx, -sx, 0, 0, sx, cx, 0], Y = [cy, 0, sy, 0, 0, 1, 0, 0, -sy, 0, cy, 0], Z = [cz, -sz, 0, 0, sz, cz, 0, 0, 0, 0, 1, 0];
    return mul(Z, mul(Y, X));
  }
  const apply = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3], M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7], M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11]];
  function faceRects(cube, tw, th) {
    const [w, h, d] = cube.size;
    const out = {};
    if (cube.uv && !Array.isArray(cube.uv) && typeof cube.uv === "object") {
      ["north", "south", "east", "west", "up", "down"].forEach((f) => {
        const u2 = cube.uv[f];
        if (!u2 || !Array.isArray(u2.uv)) return;
        const sz = Array.isArray(u2.uv_size) ? u2.uv_size : [0, 0];
        out[f] = { x: u2.uv[0], y: u2.uv[1], w: sz[0], h: sz[1] };
      });
      return out;
    }
    const u = Array.isArray(cube.uv) ? cube.uv[0] : 0, v = Array.isArray(cube.uv) ? cube.uv[1] : 0;
    const fw = Math.floor(w), fh = Math.floor(h), fd = Math.floor(d);
    out.east = { x: u, y: v + fd, w: fd, h: fh };
    out.north = { x: u + fd, y: v + fd, w: fw, h: fh };
    out.west = { x: u + fd + fw, y: v + fd, w: fd, h: fh };
    out.south = { x: u + fd + fw + fd, y: v + fd, w: fw, h: fh };
    out.up = { x: u + fd, y: v, w: fw, h: fd };
    out.down = { x: u + fd + fw, y: v, w: fw, h: fd };
    if (cube.mirror) {
      const e = out.east;
      out.east = out.west;
      out.west = e;
      Object.keys(out).forEach((k) => {
        out[k] = Object.assign({}, out[k], { flipU: true });
      });
    }
    return out;
  }
  function uvRects(model, boneName) {
    const out = [];
    model.bones.forEach((b) => {
      if (boneName && b.name !== boneName) return;
      b.cubes.forEach((c, ci) => {
        const r = faceRects(c, model.texW, model.texH);
        Object.keys(r).forEach((f) => out.push({ bone: b.name, cube: ci, face: f, x: r[f].x, y: r[f].y, w: r[f].w, h: r[f].h }));
      });
    });
    return out;
  }
  function corners(o, s, f) {
    const x0 = o[0], y0 = o[1], z0 = o[2], x1 = o[0] + s[0], y1 = o[1] + s[1], z1 = o[2] + s[2];
    switch (f) {
      case "north":
        return [[x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0]];
      case "south":
        return [[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]];
      case "east":
        return [[x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]];
      case "west":
        return [[x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]];
      case "up":
        return [[x1, y1, z1], [x0, y1, z1], [x0, y1, z0], [x1, y1, z0]];
      default:
        return [[x1, y0, z0], [x0, y0, z0], [x0, y0, z1], [x1, y0, z1]];
    }
  }
  const SHADE = { up: 1, down: 0.5, north: 0.82, south: 0.82, east: 0.66, west: 0.66 };
  const MATH = {
    sin: (d) => Math.sin(d * D2R),
    cos: (d) => Math.cos(d * D2R),
    asin: (v) => Math.asin(v) / D2R,
    acos: (v) => Math.acos(v) / D2R,
    atan: (v) => Math.atan(v) / D2R,
    atan2: (a, b) => Math.atan2(a, b) / D2R,
    abs: Math.abs,
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    trunc: Math.trunc,
    sqrt: Math.sqrt,
    pow: Math.pow,
    min: Math.min,
    max: Math.max,
    exp: Math.exp,
    ln: Math.log,
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    lerp: (a, b, t) => a + (b - a) * t,
    mod: (a, b) => a % b,
    pi: Math.PI,
    random: () => 0.5,
    die_roll: (n, a, b) => n * (a + b) / 2,
    hermite_blend: (t) => 3 * t * t - 2 * t * t * t,
    lerprotate: (a, b, t) => a + (b - a) * t
  };
  const zeroProxy = (base) => new Proxy(base, { get: (t, k) => k in t ? t[k] : 0, has: () => true });
  const mathProxy = new Proxy(MATH, { get: (t, k) => k in t ? t[k] : () => 0 });
  const cache = new Map();
  function compile(expr) {
    if (cache.has(expr)) return cache.get(expr);
    let src = String(expr).toLowerCase().trim();
    let fn = null;
    if (/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/.test(src)) {
      const n = +src;
      fn = () => n;
    } else if (/^[a-z0-9_.+\-*/%()<>=!&|?:,\s]*$/.test(src)) {
      src = src.replace(/\bmath\.(\w+)/g, "M.$1").replace(/\b(?:query|q)\.(\w+)/g, "Q.$1").replace(/\b(?:variable|v)\.(\w+)/g, "V.$1").replace(/\btemp\.(\w+)/g, "T.$1").replace(/\bthis\b/g, "0").replace(/\btrue\b/g, "1").replace(/\bfalse\b/g, "0");
      src = src.replace(/;\s*$/, "");
      try {
        fn = new Function("M", "Q", "V", "T", "return (" + src + ");");
      } catch (e) {
        fn = null;
      }
    }
    cache.set(expr, fn);
    return fn;
  }
  function evalExpr(e, env) {
    if (typeof e === "number") return e;
    const fn = compile(e);
    if (!fn) return 0;
    try {
      const r = fn(mathProxy, env.Q, env.V, env.T);
      return typeof r === "number" && isFinite(r) ? r : r ? 1 : 0;
    } catch (err) {
      return 0;
    }
  }
  function evalVec(v, env) {
    if (v === void 0 || v === null) return null;
    if (Array.isArray(v)) return [evalExpr(v[0], env), evalExpr(v[1], env), evalExpr(v[2], env)];
    if (typeof v === "number" || typeof v === "string") {
      const n = evalExpr(v, env);
      return [n, n, n];
    }
    return null;
  }
  function sampleChannel(ch, t, env) {
    if (ch === void 0 || ch === null) return null;
    if (Array.isArray(ch) || typeof ch === "number" || typeof ch === "string") return evalVec(ch, env);
    if (typeof ch !== "object") return null;
    const keys = Object.keys(ch).filter((k) => !isNaN(parseFloat(k))).map((k) => ({ t: parseFloat(k), k })).sort((a, b) => a.t - b.t);
    if (!keys.length) return ch.vector ? evalVec(ch.vector, env) : null;
    const val = (k, side) => {
      const x = ch[k];
      if (x && !Array.isArray(x) && typeof x === "object") return evalVec(side === "pre" ? x.pre || x.post : x.post || x.pre, env);
      return evalVec(x, env);
    };
    if (t <= keys[0].t) return val(keys[0].k, "post");
    const last = keys[keys.length - 1];
    if (t >= last.t) return val(last.k, "pre");
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t >= a.t && t <= b.t) {
        const A = val(a.k, "post"), B = val(b.k, "pre");
        if (!A || !B) return A || B;
        const f = (t - a.t) / (b.t - a.t || 1);
        return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f];
      }
    }
    return null;
  }
  function create(canvas, hooks) {
    hooks = hooks || {};
    const ctx = canvas.getContext("2d");
    const V = { model: null, tex: null, texKey: 0, yaw: 150, pitch: 20, zoom: 1, hidden: new Set(), sel: null, anim: null, playing: false, speed: 1, walk: 1, t: 0, wire: false, radius: 20, center: [0, 12, 0], faces: [], dirty: true, raf: 0, last: 0, w: 300, h: 300, dpr: 1, bg: "" };
    function fit() {
      const r = canvas.getBoundingClientRect();
      V.dpr = Math.min(2, window.devicePixelRatio || 1);
      V.w = Math.max(40, r.width);
      V.h = Math.max(40, r.height);
      canvas.width = Math.round(V.w * V.dpr);
      canvas.height = Math.round(V.h * V.dpr);
      V.dirty = true;
    }
    function bounds() {
      const m = V.model;
      if (!m) return;
      let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      m.bones.forEach((b) => b.cubes.forEach((c) => {
        for (let i = 0; i < 3; i++) {
          mn[i] = Math.min(mn[i], c.origin[i]);
          mx[i] = Math.max(mx[i], c.origin[i] + c.size[i]);
        }
      }));
      if (mn[0] > mx[0]) {
        mn = [-8, 0, -8];
        mx = [8, 16, 8];
      }
      V.center = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
      V.radius = Math.max(6, Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2);
    }
    function boneMatrices() {
      const m = V.model, out = new Map(), env = envNow();
      const anim = V.anim, tt = animTime();
      const get = (b, depth) => {
        if (out.has(b)) return out.get(b);
        if (depth > 40) return ident();
        let r = b.rotation.slice(), p = [0, 0, 0], s = [1, 1, 1];
        if (anim && anim.bones) {
          const ab = anim.bones[b.name] || anim.bones[b.name.toLowerCase()];
          if (ab) {
            const ar = sampleChannel(ab.rotation, tt, env), ap = sampleChannel(ab.position, tt, env), as = sampleChannel(ab.scale, tt, env);
            if (ar) r = [r[0] + ar[0], r[1] + ar[1], r[2] + ar[2]];
            if (ap) p = [-ap[0], ap[1], ap[2]];
            if (as) s = as;
          }
        }
        const pv = b.pivot;
        let M = mul(trans(pv[0] + p[0], pv[1] + p[1], pv[2] + p[2]), mul(rot(r[0], r[1], r[2]), mul(scl(s[0], s[1], s[2]), trans(-pv[0], -pv[1], -pv[2]))));
        if (b.parentRef && b.parentRef !== b) M = mul(get(b.parentRef, depth + 1), M);
        out.set(b, M);
        return M;
      };
      m.bones.forEach((b) => get(b, 0));
      return out;
    }
    function animTime() {
      const a = V.anim;
      if (!a) return 0;
      const len = num(a.animation_length, 0);
      if (len > 0) {
        if (a.loop === true) return V.t % len;
        if (a.loop === "hold_on_last_frame") return Math.min(V.t, len);
        return V.t % len;
      }
      return V.t;
    }
    function envNow() {
      const t = animTime();
      return {
        Q: zeroProxy({ anim_time: t, life_time: V.t, ground_speed: V.walk * 4, modified_distance_moved: V.t * V.walk * 4, modified_move_speed: V.walk, is_on_ground: 1, is_alive: 1, delta_time: 0.016, time_stamp: V.t * 20, yaw_speed: 0, is_in_water: 0, is_moving: V.walk > 0 ? 1 : 0, is_sneaking: 0, is_baby: 0 }),
        V: zeroProxy({ attack_time: 0, tcos0: Math.cos(V.t * V.walk * 4 * 0.6662 * 5) * 0, swim_amount: 0 }),
        T: zeroProxy({})
      };
    }
    function project(p) {
      const c = V.center;
      const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
      const cy = Math.cos(V.yaw * D2R), sy = Math.sin(V.yaw * D2R), cp = Math.cos(V.pitch * D2R), sp = Math.sin(V.pitch * D2R);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      return [x1, y2, z2];
    }
    function build() {
      const m = V.model;
      V.faces = [];
      if (!m) return;
      const mats = boneMatrices();
      const dist = V.radius * 4;
      const sc = Math.min(V.w, V.h) / (V.radius * 2.6) * V.zoom;
      m.bones.forEach((b) => {
        if (b.neverRender || V.hidden.has(b.name)) return;
        const M = mats.get(b);
        b.cubes.forEach((c, ci) => {
          const inf = c.inflate || 0;
          const o = [c.origin[0] - inf, c.origin[1] - inf, c.origin[2] - inf], s = [c.size[0] + inf * 2, c.size[1] + inf * 2, c.size[2] + inf * 2];
          const rects = faceRects(c, m.texW, m.texH);
          let CM = null;
          if (c.rotation) CM = mul(trans(c.pivot[0], c.pivot[1], c.pivot[2]), mul(rot(c.rotation[0], c.rotation[1], c.rotation[2]), trans(-c.pivot[0], -c.pivot[1], -c.pivot[2])));
          ["north", "south", "east", "west", "up", "down"].forEach((f) => {
            const rect = rects[f];
            if (!rect) return;
            const pts3 = corners(o, s, f).map((p) => apply(M, CM ? apply(CM, p) : p));
            const pr = pts3.map((p) => {
              const v = project(p);
              const k = dist / (dist - v[2]);
              return { x: V.w / 2 + v[0] * sc * k, y: V.h / 2 - v[1] * sc * k, z: v[2] };
            });
            let area = 0;
            for (let i = 0; i < 4; i++) {
              const a = pr[i], q = pr[(i + 1) % 4];
              area += a.x * q.y - q.x * a.y;
            }
            if (area <= 0 && !V.wire) return;
            const z = (pr[0].z + pr[1].z + pr[2].z + pr[3].z) / 4;
            V.faces.push({ pr, z, rect, f, bone: b.name, cube: ci });
          });
        });
      });
      V.faces.sort((a, b) => a.z - b.z);
    }
    function tri(t0, t1, t2, s0, s1, s2, img) {
      const den = (t1[0] - t0[0]) * (t2[1] - t0[1]) - (t2[0] - t0[0]) * (t1[1] - t0[1]);
      if (Math.abs(den) < 1e-9) return;
      const a = ((s1.x - s0.x) * (t2[1] - t0[1]) - (s2.x - s0.x) * (t1[1] - t0[1])) / den;
      const c = ((s2.x - s0.x) * (t1[0] - t0[0]) - (s1.x - s0.x) * (t2[0] - t0[0])) / den;
      const b = ((s1.y - s0.y) * (t2[1] - t0[1]) - (s2.y - s0.y) * (t1[1] - t0[1])) / den;
      const d = ((s2.y - s0.y) * (t1[0] - t0[0]) - (s1.y - s0.y) * (t2[0] - t0[0])) / den;
      const e = s0.x - a * t0[0] - c * t0[1], f = s0.y - b * t0[0] - d * t0[1];
      const cx = (s0.x + s1.x + s2.x) / 3, cy = (s0.y + s1.y + s2.y) / 3;
      const grow = (p) => {
        const dx = p.x - cx, dy = p.y - cy, l = Math.hypot(dx, dy) || 1;
        return { x: p.x + dx / l * 1.1, y: p.y + dy / l * 1.1 };
      };
      const g0 = grow(s0), g1 = grow(s1), g2 = grow(s2);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(g0.x, g0.y);
      ctx.lineTo(g1.x, g1.y);
      ctx.lineTo(g2.x, g2.y);
      ctx.closePath();
      ctx.clip();
      ctx.transform(a, b, c, d, e, f);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }
    function draw() {
      V.dirty = false;
      ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
      ctx.clearRect(0, 0, V.w, V.h);
      ctx.imageSmoothingEnabled = false;
      const bg = ctx.createLinearGradient(0, 0, 0, V.h);
      bg.addColorStop(0, "#23232b");
      bg.addColorStop(1, "#17171a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, V.w, V.h);
      const m = V.model;
      if (!m) return;
      build();
      const img = V.tex, iw = img ? img.width || img.naturalWidth : 0, ih = img ? img.height || img.naturalHeight : 0;
      const sx = iw ? iw / m.texW : 1, sy = ih ? ih / m.texH : 1;
      V.faces.forEach((fc) => {
        const r = fc.rect, pr = fc.pr;
        if (img && iw) {
          let x = r.x * sx, y = r.y * sy, w = r.w * sx, h = r.h * sy;
          if (w < 0) {
            x += w;
            w = -w;
          }
          if (h < 0) {
            y += h;
            h = -h;
          }
          let T = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
          if (r.flipU) T = [T[1], T[0], T[3], T[2]];
          if (fc.f === "down") T = [T[3], T[2], T[1], T[0]];
          tri(T[0], T[1], T[2], pr[0], pr[1], pr[2], img);
          tri(T[0], T[2], T[3], pr[0], pr[2], pr[3], img);
        } else {
          ctx.fillStyle = "#6f6f7c";
          ctx.beginPath();
          ctx.moveTo(pr[0].x, pr[0].y);
          pr.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
          ctx.fill();
        }
        const sh = SHADE[fc.f];
        if (sh < 1) {
          ctx.fillStyle = "rgba(0,0,0," + (1 - sh).toFixed(2) + ")";
          ctx.beginPath();
          ctx.moveTo(pr[0].x, pr[0].y);
          pr.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
          ctx.closePath();
          ctx.fill();
        }
        const isSel = V.sel && fc.bone === V.sel;
        if (V.wire || isSel) {
          ctx.strokeStyle = isSel ? "#14b8a6" : "rgba(255,255,255,.35)";
          ctx.lineWidth = isSel ? 1.6 : 0.8;
          ctx.beginPath();
          ctx.moveTo(pr[0].x, pr[0].y);
          pr.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
          ctx.closePath();
          ctx.stroke();
        }
      });
    }
    function frame(ts) {
      V.raf = 0;
      if (V.playing) {
        const dt = V.last ? Math.min(0.1, (ts - V.last) / 1e3) : 0;
        V.t += dt * V.speed;
        V.dirty = true;
      }
      V.last = V.playing ? ts : 0;
      if (V.dirty) draw();
      if (V.alive) V.raf = requestAnimationFrame(frame);
    }
    V.alive = true;
    const pointers = new Map();
    let moved = 0, pinch = 0;
    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });
    canvas.addEventListener("pointermove", (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) V.zoom = Math.max(0.3, Math.min(6, V.zoom * d / pinch));
        pinch = d;
      } else {
        V.yaw -= dx * 0.6;
        V.pitch = Math.max(-89, Math.min(89, V.pitch + dy * 0.5));
      }
      V.dirty = true;
    });
    const up = (e) => {
      const had = pointers.has(e.pointerId);
      pointers.delete(e.pointerId);
      pinch = 0;
      if (had && e.type === "pointerup" && moved < 5 && pointers.size === 0) {
        const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        for (let i = V.faces.length - 1; i >= 0; i--) {
          const pr = V.faces[i].pr;
          let inside = false;
          for (let a = 0, b = 3; a < 4; b = a++) {
            if (pr[a].y > y !== pr[b].y > y && x < (pr[b].x - pr[a].x) * (y - pr[a].y) / (pr[b].y - pr[a].y) + pr[a].x) inside = !inside;
          }
          if (inside) {
            if (hooks.onPick) hooks.onPick(V.faces[i].bone, V.faces[i].cube);
            return;
          }
        }
      }
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      V.zoom = Math.max(0.3, Math.min(6, V.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
      V.dirty = true;
    }, { passive: false });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(canvas);
    fit();
    V.raf = requestAnimationFrame(frame);
    const api = {
      setModel(text, id) {
        V.model = text ? parseModelWithParents(text, id) : null;
        V.hidden = new Set();
        bounds();
        V.dirty = true;
        return V.model;
      },
      get model() {
        return V.model;
      },
      setTexture(src) {
        V.tex = src || null;
        V.dirty = true;
      },
      setAnimation(def) {
        V.anim = def || null;
        V.t = 0;
        V.dirty = true;
      },
      play(on) {
        V.playing = on !== void 0 ? !!on : !V.playing;
        V.dirty = true;
        return V.playing;
      },
      get playing() {
        return V.playing;
      },
      setSpeed(n) {
        V.speed = n;
      },
      setWalk(n) {
        V.walk = n;
        V.dirty = true;
      },
      setHidden(name, hide) {
        if (hide) V.hidden.add(name);
        else V.hidden.delete(name);
        V.dirty = true;
      },
      isHidden: (n) => V.hidden.has(n),
      select(n) {
        V.sel = n;
        V.dirty = true;
      },
      setWire(w) {
        V.wire = !!w;
        V.dirty = true;
      },
      resetView() {
        V.yaw = 150;
        V.pitch = 20;
        V.zoom = 1;
        V.dirty = true;
      },
      view(yaw, pitch) {
        V.yaw = yaw;
        V.pitch = pitch;
        V.dirty = true;
      },
      invalidate() {
        V.dirty = true;
      },
      snapshot() {
        draw();
        return canvas.toDataURL("image/png");
      },
      destroy() {
        V.alive = false;
        if (V.raf) cancelAnimationFrame(V.raf);
        if (ro) ro.disconnect();
      }
    };
    return api;
  }
  return { create, parseModel: parseModelWithParents, uvRects, faceRects, evalExpr, sampleChannel };
});
