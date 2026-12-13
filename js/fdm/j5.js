const TL = { ppx: 90, scroll: 0, dragKf: null, scrub: false };
const curAnimObj = () => S.anims.find((a) => a.id === S.curAnim) || null;
function newAnim(silent, name) {
  const a = { id: uid(), name: name || "animacion." + (S.anims.length + 1), length: 2, loop: "loop", animators: {} };
  S.anims.push(a);
  S.curAnim = a.id;
  S.time = 0;
  if (!silent) {
    commit();
    refreshAll();
  }
  return a;
}
function evalTrack(tr, t, def) {
  if (!tr || !tr.length) return def.slice();
  if (t <= tr[0].t) return tr[0].v.slice();
  const l = tr[tr.length - 1];
  if (t >= l.t) return l.v.slice();
  for (let i = 0; i < tr.length - 1; i++) {
    const a = tr[i], b = tr[i + 1];
    if (t >= a.t && t <= b.t) {
      if (a.interp === "step") return a.v.slice();
      let k = (t - a.t) / (b.t - a.t || 1);
      if (a.interp === "smooth") k = k * k * (3 - 2 * k);
      return a.v.map((v, j) => v + (b.v[j] - v) * k);
    }
  }
  return l.v.slice();
}
function animator(a, id) {
  return a.animators[id] || (a.animators[id] = { pos: [], rot: [], scl: [] });
}
const TK = ["pos", "rot", "scl"], TKN = { pos: "Posici\xF3n", rot: "Rotaci\xF3n", scl: "Escala" }, TKDEF = { pos: [0, 0, 0], rot: [0, 0, 0], scl: [1, 1, 1] };
const snapT = (t) => Math.round(t * S.set.fps) / S.set.fps;
function setKey(a, id, ch, t, v, interp) {
  const an = animator(a, id), tr = an[ch];
  t = snapT(clamp(t, 0, a.length));
  const ex = tr.find((k2) => Math.abs(k2.t - t) < 1e-4);
  if (ex) {
    ex.v = v.slice();
    if (interp) ex.interp = interp;
    return ex;
  }
  const k = { t, v: v.slice(), interp: interp || "linear" };
  tr.push(k);
  tr.sort((p, q) => p.t - q.t);
  return k;
}
function poseVal(id, ch) {
  const p = S.pose && S.pose[id] && S.pose[id][ch];
  if (p) return p.slice();
  const a = curAnimObj();
  return evalTrack(a && a.animators[id] ? a.animators[id][ch] : null, S.time, TKDEF[ch]);
}
function setPoseOrKey(id, ch, val) {
  const a = curAnimObj();
  if (!a) return;
  if (S.set.autokey) {
    const k = setKey(a, id, ch, S.time, val);
    S.selKf = { id, ch, t: k.t };
    if (S.pose[id]) {
      delete S.pose[id][ch];
    }
  } else {
    (S.pose[id] = S.pose[id] || {})[ch] = val.slice();
  }
}
function animDelta(id, kind, axis, inc, sign) {
  const a = curAnimObj();
  if (!a) return;
  const ch = kind === "move" ? "pos" : kind === "rotate" ? "rot" : "scl";
  const cur = poseVal(id, ch);
  if (ch === "scl") {
    cur[axis] = Math.max(0.01, cur[axis] + inc * 0.0625 * (sign || 1));
  } else cur[axis] += inc;
  cur[axis] = Math.round(cur[axis] * 1e3) / 1e3;
  setPoseOrKey(id, ch, cur);
  if (!S.set.autokey && !animDelta.told) {
    animDelta.told = true;
    toast("Pose provisional \xB7 pulsa \u25C7 para guardar el keyframe");
  }
  renderTools();
}
function kfHere() {
  const a = curAnimObj();
  if (!a) {
    toast("Primero crea una animaci\xF3n");
    return;
  }
  const ids = rootSel();
  if (!ids.length) {
    toast("Selecciona un hueso o cubo");
    return;
  }
  let n = 0;
  ids.forEach((id) => {
    const draft = S.pose[id] ? Object.keys(S.pose[id]) : [];
    const chans = draft.length ? draft : TK;
    chans.forEach((ch) => {
      const v = poseVal(id, ch);
      setKey(a, id, ch, S.time, v);
      n++;
    });
    delete S.pose[id];
  });
  commit();
  applyTransforms();
  renderTimeline();
  renderAnimPanel();
  renderTools();
  updateHint();
  toast("Keyframe guardado en " + S.time.toFixed(2) + " s");
}
function discardPose() {
  S.pose = {};
  applyTransforms();
  renderAnimPanel();
  renderTools();
  toast("Pose descartada");
}
function delSelKf() {
  const a = curAnimObj(), k = S.selKf;
  if (!a || !k) return false;
  const an = a.animators[k.id];
  if (!an) return false;
  const tr = an[k.ch];
  const i = tr.findIndex((x) => Math.abs(x.t - k.t) < 1e-4);
  if (i < 0) return false;
  tr.splice(i, 1);
  S.selKf = null;
  commit();
  applyTransforms();
  renderTimeline();
  renderAnimPanel();
  return true;
}
function setTime(t, silent) {
  const a = curAnimObj();
  S.pose = {};
  S.time = clamp(snapT(t), 0, a ? a.length : 0);
  applyTransforms();
  if (!silent) {
    updateTimeUI();
    renderAnimPanel();
    renderTools();
  }
}
function togglePlay() {
  const a = curAnimObj();
  if (!a) {
    toast("Primero crea una animaci\xF3n");
    return;
  }
  if (S.mode !== "animate") setMode("animate");
  S.pose = {};
  S.playing = !S.playing;
  if (S.playing && S.time >= a.length - 1e-3 && a.loop !== "loop") S.time = 0;
  renderTools();
  updateTimeUI();
}
function exampleAnim() {
  const by = (n) => Object.keys(S.groups).find((id) => S.groups[id].name === n);
  const r = { cab: by("cabeza"), bd: by("brazo_der"), bi: by("brazo_izq"), pd: by("pierna_der"), pi: by("pierna_izq"), co: by("cola"), al: by("aleta_izq"), tp: by("tapa") };
  let a = null;
  if (r.pd && r.pi) {
    a = newAnim(true, "caminar");
    a.length = 1;
    a.loop = "loop";
    [[r.pd, 35, -35], [r.pi, -35, 35], [r.bd, -30, 30], [r.bi, 30, -30]].forEach(([id, x0, x1]) => {
      if (!id) return;
      setKey(a, id, "rot", 0, [x0, 0, 0], "smooth");
      setKey(a, id, "rot", 0.5, [x1, 0, 0], "smooth");
      setKey(a, id, "rot", 1, [x0, 0, 0], "smooth");
    });
  } else if (r.co) {
    a = newAnim(true, "nadar");
    a.length = 1;
    a.loop = "loop";
    setKey(a, r.co, "rot", 0, [0, -25, 0], "smooth");
    setKey(a, r.co, "rot", 0.5, [0, 25, 0], "smooth");
    setKey(a, r.co, "rot", 1, [0, -25, 0], "smooth");
  } else if (r.tp) {
    a = newAnim(true, "abrir");
    a.length = 1;
    a.loop = "hold";
    setKey(a, r.tp, "rot", 0, [0, 0, 0], "smooth");
    setKey(a, r.tp, "rot", 0.6, [-100, 0, 0], "smooth");
  }
  if (!a) {
    toast("No encontr\xE9 huesos conocidos (pierna_der, cola, tapa\u2026). Crea la animaci\xF3n a mano.");
    return;
  }
  commit();
  applyTransforms();
  refreshAll();
  toast("Ejemplo \xAB" + a.name + "\xBB insertado: ya es tuyo para editar");
}
function createAnim() {
  prompt2("Nombre de la animaci\xF3n", "animacion." + (S.anims.length + 1), (n) => {
    const q = newAnim(true, n);
    commit();
    refreshAll();
    toast("Animaci\xF3n \xAB" + q.name + "\xBB creada vac\xEDa");
  });
}
function stopAnim() {
  S.playing = false;
  setTime(0);
  renderTools();
}
function tickPlay(dt) {
  const a = curAnimObj();
  if (!a) {
    S.playing = false;
    return;
  }
  let t = S.time + dt;
  if (t >= a.length) {
    if (a.loop === "loop") t = t % Math.max(a.length, 0.05);
    else if (a.loop === "hold") {
      t = a.length;
      S.playing = false;
      renderTools();
    } else {
      t = 0;
      S.playing = false;
      renderTools();
    }
  }
  S.time = t;
  applyTransforms();
  updateTimeUI();
}
function updateTimeUI() {
  const a = curAnimObj();
  if (!a) return;
  const ph = $("#phead");
  if (ph) ph.style.left = S.time * TL.ppx + "px";
  const tv = $("#tlTime");
  if (tv && document.activeElement !== tv) tv.value = S.time.toFixed(2);
  const pb = $("#tlPlay");
  if (pb) pb.innerHTML = icon(S.playing ? "pause" : "play", "sm");
  const pl = $("#anPhead");
  if (pl && document.activeElement !== pl) pl.value = S.time.toFixed(2);
}
function animEmpty() {
  const ex = Object.values(S.groups).some((g) => ["pierna_der", "cola", "tapa"].includes(g.name));
  return '<div class="empty"><b>A\xFAn no hay animaciones</b>Nada se crea solo. Empieza una animaci\xF3n vac\xEDa y ponle keyframes t\xFA mismo.</div><div class="row wrap" style="justify-content:center"><button class="btn pri" data-an="new">' + icon("plus", "sm") + "Crear animaci\xF3n</button>" + (ex ? '<button class="btn" data-an="example">' + icon("wand", "sm") + "Insertar ejemplo</button>" : "") + '</div><div class="hint" style="margin-top:12px;text-align:center">C\xF3mo se anima: elige un hueso, mueve el tiempo, posa con el gizmo y pulsa \u25C7 para guardar el keyframe.</div>';
}
function renderAnimPanel() {
  const b = $("#animBody");
  if (!b) return;
  if (S.mode !== "animate" && !isMobile()) return;
  const a = curAnimObj();
  let h = "";
  if (!a) {
    b.innerHTML = animEmpty();
    return;
  }
  h += '<div class="sec"><h4>Animaci\xF3n</h4><div class="row"><select class="sel" id="anSel">' + S.anims.map((x) => '<option value="' + x.id + '"' + (x.id === S.curAnim ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") + '</select></div><div class="row wrap"><button class="btn sm pri" data-an="new">' + icon("plus", "sm") + 'Nueva</button><button class="btn sm" data-an="dup">' + icon("copy", "sm") + 'Duplicar</button><button class="btn sm" data-an="ren">' + icon("rename", "sm") + '</button><button class="btn sm danger" data-an="del">' + icon("trash", "sm") + "</button></div></div>";
  if (hasPose()) h += '<div class="banner">' + icon("diamond", "sm") + '<span style="flex:1">Pose sin guardar. Pulsa \u25C7 para crear el keyframe o desc\xE1rtala.</span><button class="btn sm" data-an="kfAll">Guardar</button><button class="btn sm ghost" data-an="discard">Descartar</button></div>';
  const id = S.sel[S.sel.length - 1];
  if (!id) {
    h += '<div class="sec"><h4>Pose</h4><div class="hint">Selecciona un hueso o cubo en la escena. Al moverlo o rotarlo con el gizmo se prepara una pose; el keyframe solo se guarda cuando t\xFA lo pides.</div></div>';
  } else {
    const d = nodeData(id), an = a.animators[id] || { pos: [], rot: [], scl: [] };
    h += '<div class="sec"><h4>\xAB' + esc(d.name) + "\xBB \xB7 " + S.time.toFixed(2) + " s</h4>";
    TK.forEach((ch) => {
      const v = poseVal(id, ch), has = an[ch].some((k2) => Math.abs(k2.t - S.time) < 1e-4), dirty = !!(S.pose[id] && S.pose[id][ch]);
      h += '<div class="row"><span class="lbl" style="min-width:70px">' + TKN[ch] + (dirty ? " \u2022" : "") + '</span><span class="grow"></span><button class="ibtn' + (has ? " on" : "") + '" data-an="kf:' + ch + '" aria-label="Keyframe ' + TKN[ch] + '" title="A\xF1adir o quitar keyframe de ' + TKN[ch].toLowerCase() + '">' + icon("diamond", "sm") + '</button></div><div class="row">' + nf("X", "p." + ch + ".0", v[0], "x", ch === "scl" ? 0.05 : 1) + nf("Y", "p." + ch + ".1", v[1], "y", ch === "scl" ? 0.05 : 1) + nf("Z", "p." + ch + ".2", v[2], "z", ch === "scl" ? 0.05 : 1) + "</div>";
    });
    h += '<div class="row wrap"><button class="btn pri" data-an="kfAll">' + icon("diamond", "sm") + "Guardar keyframe</button></div></div>";
    const k = S.selKf, kk = k && a.animators[k.id] && a.animators[k.id][k.ch].find((x) => Math.abs(x.t - k.t) < 1e-4);
    if (kk) {
      h += '<div class="sec"><h4>Keyframe elegido \xB7 ' + TKN[k.ch] + " \xB7 " + kk.t.toFixed(2) + ' s</h4><div class="row"><span class="lbl">Interpolar</span><select class="sel" id="kfInterp"><option value="linear"' + (kk.interp === "linear" ? " selected" : "") + '>Lineal</option><option value="smooth"' + (kk.interp === "smooth" ? " selected" : "") + '>Suave</option><option value="step"' + (kk.interp === "step" ? " selected" : "") + '>Escal\xF3n</option></select></div><div class="row wrap"><button class="btn sm danger" data-an="kfdel">' + icon("trash", "sm") + "Borrar keyframe</button></div></div>";
    }
    h += '<div class="sec"><h4>Hueso</h4><div class="row wrap"><button class="btn sm" data-an="discard">Descartar pose</button><button class="btn sm danger" data-an="reset">Borrar sus keyframes</button></div></div>';
  }
  h += '<div class="sec"><h4>Ajustes</h4><div class="row"><span class="lbl">Duraci\xF3n</span>' + nf("s", "anLen", a.length, "", 0.25) + '</div><div class="row"><span class="lbl">Final</span><select class="sel" id="anLoop"><option value="loop"' + (a.loop === "loop" ? " selected" : "") + '>Repetir</option><option value="once"' + (a.loop === "once" ? " selected" : "") + '>Una vez (vuelve al inicio)</option><option value="hold"' + (a.loop === "hold" ? " selected" : "") + '>Una vez (mantiene la pose)</option></select></div><div class="row"><span class="lbl">Cuadros/s</span>' + nf("fps", "fps", S.set.fps, "", 1) + '</div><div class="row"><label class="row" style="margin:0;gap:8px"><input type="checkbox" id="anAuto" ' + (S.set.autokey ? "checked" : "") + ">Crear keyframe autom\xE1tico al mover</label></div></div>";
  b.innerHTML = h;
}
function initAnimPanel() {
  const b = $("#animBody");
  b.addEventListener("click", (e) => {
    const x = e.target.closest("[data-an]");
    if (!x) return;
    const [k, v] = x.dataset.an.split(":"), a = curAnimObj();
    switch (k) {
      case "new":
        createAnim();
        break;
      case "example":
        exampleAnim();
        break;
      case "dup":
        if (a) {
          const c = JSON.parse(JSON.stringify(a));
          c.id = uid();
          c.name = a.name + "_copia";
          S.anims.push(c);
          S.curAnim = c.id;
          commit();
          refreshAll();
        }
        break;
      case "ren":
        if (a) prompt2("Nombre de la animaci\xF3n", a.name, (n) => {
          a.name = n;
          commit();
          refreshAll();
        });
        break;
      case "del":
        if (a) {
          S.anims = S.anims.filter((q) => q !== a);
          S.curAnim = S.anims[0] ? S.anims[0].id : null;
          S.time = 0;
          S.pose = {};
          commit();
          applyTransforms();
          refreshAll();
        }
        break;
      case "kf": {
        const id = S.sel[S.sel.length - 1];
        if (!a || !id) break;
        const an = animator(a, id), tr = an[v], i = tr.findIndex((q) => Math.abs(q.t - S.time) < 1e-4);
        if (i >= 0) tr.splice(i, 1);
        else setKey(a, id, v, S.time, poseVal(id, v));
        if (S.pose[id]) delete S.pose[id][v];
        commit();
        applyTransforms();
        renderAnimPanel();
        renderTimeline();
        renderTools();
        break;
      }
      case "kfdel":
        delSelKf();
        break;
      case "kfAll":
        kfHere();
        break;
      case "discard":
        discardPose();
        break;
      case "reset": {
        const id = S.sel[S.sel.length - 1];
        if (a && id) {
          delete a.animators[id];
          delete S.pose[id];
          S.selKf = null;
          commit();
          applyTransforms();
          refreshAll();
        }
        break;
      }
    }
  });
  b.addEventListener("change", (e) => {
    const t = e.target, a = curAnimObj();
    if (t.id === "anSel") {
      S.curAnim = t.value;
      S.time = 0;
      S.selKf = null;
      S.pose = {};
      applyTransforms();
      refreshAll();
      return;
    }
    if (!a) return;
    if (t.id === "anLoop") {
      a.loop = t.value;
      commit();
      return;
    }
    if (t.id === "anAuto") {
      S.set.autokey = t.checked;
      renderTools();
      updateHint();
      return;
    }
    if (t.id === "kfInterp") {
      const k = S.selKf, kk = k && a.animators[k.id][k.ch].find((q) => Math.abs(q.t - k.t) < 1e-4);
      if (kk) {
        kk.interp = t.value;
        commit();
        applyTransforms();
      }
      return;
    }
    if (t.dataset.k === "anLen") {
      a.length = clamp(parseFloat(t.value) || 1, 0.1, 300);
      commit();
      renderTimeline();
      return;
    }
    if (t.dataset.k === "fps") {
      S.set.fps = clamp(parseInt(t.value, 10) || 20, 1, 120);
      renderTimeline();
      return;
    }
    if (t.dataset.k && t.dataset.k.startsWith("p.")) {
      const id = S.sel[S.sel.length - 1];
      if (!id) return;
      if (S.set.autokey) commit();
      renderAnimPanel();
      renderTimeline();
      renderTools();
    }
  });
  b.addEventListener("input", (e) => {
    const t = e.target, a = curAnimObj();
    if (!a || !t.dataset.k || !t.dataset.k.startsWith("p.")) return;
    const [, ch, ax] = t.dataset.k.split("."), id = S.sel[S.sel.length - 1];
    if (!id) return;
    const v = parseFloat(t.value);
    if (isNaN(v)) return;
    const cur = poseVal(id, ch);
    cur[+ax] = v;
    setPoseOrKey(id, ch, cur);
    applyTransforms();
  });
}
function renderTimeline() {
  const head = $("#tlHead"), names = $("#tlNames"), sc = $("#tlScroll");
  if (!head) return;
  if (S.mode !== "animate" && !isTouchUI()) {
    return;
  }
  const a = curAnimObj();
  head.innerHTML = '<button class="ibtn" id="tlPlay" aria-label="Reproducir">' + icon(S.playing ? "pause" : "play", "sm") + '</button><button class="ibtn" id="tlStop" aria-label="Detener">' + icon("stop", "sm") + '</button><label class="nf"><span class="nl">t</span><input id="tlTime" type="number" step="0.05" value="' + S.time.toFixed(2) + '" aria-label="Tiempo"></label><button class="ibtn" id="tlKf" aria-label="A\xF1adir keyframe" title="A\xF1adir keyframe (K)">' + icon("diamond", "sm") + '</button><select class="sel" id="tlAnim" aria-label="Animaci\xF3n">' + (S.anims.length ? S.anims.map((x) => '<option value="' + x.id + '"' + (x.id === S.curAnim ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") : "<option>Sin animaci\xF3n</option>") + '</select><button class="ibtn" id="tlLoop" aria-label="Modo de repetici\xF3n" title="Repetici\xF3n">' + icon("loop", "sm") + '</button><span class="grow"></span><div class="legend"><span><i style="background:var(--in)"></i>Pos</span><span><i style="background:var(--ac)"></i>Rot</span><span><i style="background:var(--ok)"></i>Esc</span></div><button class="ibtn" id="tlZin" aria-label="Acercar">' + icon("plus", "sm") + '</button><button class="ibtn" id="tlZout" aria-label="Alejar">' + icon("minus", "sm") + "</button>";
  if (!a) {
    names.innerHTML = "";
    sc.innerHTML = '<div class="empty"><b>Sin animaci\xF3n</b>Crea una para empezar a poner keyframes.<div style="margin-top:10px"><button class="btn pri" data-act="animNew">' + icon("plus", "sm") + "Crear animaci\xF3n</button></div></div>";
    return;
  }
  const ids = [];
  walk(S.outliner, (n) => ids.push(n.id));
  const rows = ids.filter((id) => S.groups[id] || a.animators[id] || S.sel.includes(id));
  names.innerHTML = '<div class="tlhead">Huesos</div>' + rows.map((id) => '<div class="tlname' + (S.sel.includes(id) ? " sel" : "") + '" data-id="' + id + '"><b>' + esc(nodeData(id).name) + "</b><span>pos \xB7 rot \xB7 esc</span></div>").join("");
  const W = Math.max(a.length * TL.ppx + 80, sc.clientWidth || 300);
  let ticks = "";
  const step = TL.ppx >= 140 ? 0.25 : TL.ppx >= 70 ? 0.5 : 1;
  for (let t = 0; t <= a.length + 1e-6; t += step) {
    const x = t * TL.ppx;
    ticks += '<i style="left:' + x + 'px"></i><span style="left:' + x + 'px">' + Math.round(t * 100) / 100 + "s</span>";
  }
  let body = '<div class="tlr" id="tlRuler" style="width:' + W + 'px">' + ticks + "</div>";
  rows.forEach((id) => {
    const an = a.animators[id] || { pos: [], rot: [], scl: [] };
    body += '<div class="tlrow" data-id="' + id + '" style="width:' + W + 'px">' + TK.map((ch, ci) => '<div class="ln l' + ci + '">' + an[ch].map((k) => '<i class="kf c' + ci + (S.selKf && S.selKf.id === id && S.selKf.ch === ch && Math.abs(S.selKf.t - k.t) < 1e-4 ? " on" : "") + '" data-id="' + id + '" data-ch="' + ch + '" data-t="' + k.t + '" style="left:' + k.t * TL.ppx + 'px"></i>').join("") + "</div>").join("") + "</div>";
  });
  body += '<div class="phead" id="phead" style="left:' + S.time * TL.ppx + 'px"></div>';
  sc.innerHTML = '<div style="position:relative;width:' + W + 'px;min-height:100%">' + body + "</div>";
  sc.scrollLeft = TL.scroll;
  const nm = names;
  nm.scrollTop = sc.scrollTop;
}
function initTimeline() {
  const sc = $("#tlScroll"), names = $("#tlNames"), head = $("#tlHead");
  sc.addEventListener("scroll", () => {
    TL.scroll = sc.scrollLeft;
    names.scrollTop = sc.scrollTop;
  });
  head.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "tlPlay") togglePlay();
    else if (b.id === "tlStop") stopAnim();
    else if (b.id === "tlKf") kfHere();
    else if (b.id === "tlZin") {
      TL.ppx = clamp(TL.ppx * 1.35, 24, 300);
      renderTimeline();
    } else if (b.id === "tlZout") {
      TL.ppx = clamp(TL.ppx / 1.35, 24, 300);
      renderTimeline();
    } else if (b.id === "tlLoop") {
      const a = curAnimObj();
      if (!a) return;
      const o = ["loop", "once", "hold"], n = o[(o.indexOf(a.loop) + 1) % 3];
      a.loop = n;
      commit();
      toast({ loop: "Repetir en bucle", once: "Una vez, vuelve al inicio", hold: "Una vez, mantiene la pose final" }[n]);
      renderAnimPanel();
    }
  });
  head.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "tlTime") {
      S.playing = false;
      setTime(parseFloat(t.value) || 0);
      renderTools();
    } else if (t.id === "tlAnim") {
      S.curAnim = t.value;
      S.time = 0;
      applyTransforms();
      refreshAll();
    }
  });
  names.addEventListener("click", (e) => {
    const r = e.target.closest(".tlname");
    if (r) selectIds([r.dataset.id], e.shiftKey || e.ctrlKey ? "toggle" : null);
  });
  const scrubTo = (e) => {
    const r = sc.getBoundingClientRect(), x = e.clientX - r.left + sc.scrollLeft;
    S.playing = false;
    renderTools();
    setTime(x / TL.ppx);
  };
  sc.addEventListener("pointerdown", (e) => {
    const kf = e.target.closest(".kf");
    if (kf) {
      sc.setPointerCapture(e.pointerId);
      const id = kf.dataset.id, ch = kf.dataset.ch, t = parseFloat(kf.dataset.t);
      S.selKf = { id, ch, t };
      if (!S.sel.includes(id)) selectIds([id]);
      TL.dragKf = { id, ch, t0: t, t, x: e.clientX, moved: false };
      e.preventDefault();
      $$(".kf.on", sc).forEach((k) => k.classList.remove("on"));
      kf.classList.add("on");
      renderAnimPanel();
      return;
    }
    if (e.target.closest("#tlRuler") || e.target.closest(".tlrow")) {
      sc.setPointerCapture(e.pointerId);
      TL.scrub = true;
      scrubTo(e);
      e.preventDefault();
    }
  });
  sc.addEventListener("pointermove", (e) => {
    if (TL.dragKf) {
      const d = TL.dragKf;
      const a = curAnimObj();
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 3) d.moved = true;
      if (!d.moved) return;
      const nt = snapT(clamp(d.t0 + dx / TL.ppx, 0, a.length));
      d.t = nt;
      const el = sc.querySelector(".kf.on");
      if (el) el.style.left = nt * TL.ppx + "px";
      return;
    }
    if (TL.scrub) scrubTo(e);
  });
  const end = () => {
    if (TL.dragKf) {
      const d = TL.dragKf;
      TL.dragKf = null;
      if (d.moved && Math.abs(d.t - d.t0) > 1e-4) {
        const a = curAnimObj(), tr = a.animators[d.id][d.ch], k = tr.find((q) => Math.abs(q.t - d.t0) < 1e-4);
        if (k) {
          const clash = tr.findIndex((q) => q !== k && Math.abs(q.t - d.t) < 1e-4);
          if (clash >= 0) tr.splice(clash, 1);
          k.t = d.t;
          tr.sort((p, q) => p.t - q.t);
          S.selKf = { id: d.id, ch: d.ch, t: d.t };
          commit();
        }
      }
      applyTransforms();
      renderTimeline();
      renderAnimPanel();
    }
    TL.scrub = false;
  };
  sc.addEventListener("pointerup", end);
  sc.addEventListener("pointercancel", end);
}
