let gizmoRoot, gMove, gRot, gScale;
const HM = { move: [], rotate: [], resize: [] };
const AXC = [16743291, 8257443, 7522559];
const AXV = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function gmat(c) {
  return new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: 0.95 });
}
function buildGizmo() {
  gizmoRoot = new THREE.Group();
  gizmoRoot.visible = false;
  scene.add(gizmoRoot);
  gMove = new THREE.Group();
  gRot = new THREE.Group();
  gScale = new THREE.Group();
  const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const hitMat = () => new THREE.MeshBasicMaterial({ visible: false });
  for (let a = 0; a < 3; a++) {
    const dir = new THREE.Vector3(...AXV[a]);
    const mv = new THREE.Group();
    mv.quaternion.setFromUnitVectors(Y, dir);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 8), gmat(AXC[a]));
    sh.position.y = 0.39;
    const cn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 14), gmat(AXC[a]));
    cn.position.y = 0.9;
    const ht = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.15, 8), hitMat());
    ht.position.y = 0.58;
    ht.userData = { axis: a, kind: "move" };
    [sh, cn, ht].forEach((m) => m.renderOrder = 999);
    mv.add(sh, cn, ht);
    gMove.add(mv);
    HM.move.push(ht);
    const rq = new THREE.Quaternion().setFromUnitVectors(Z, dir);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 6, 64), gmat(AXC[a]));
    ring.quaternion.copy(rq);
    ring.renderOrder = 999;
    const hr = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 40), hitMat());
    hr.quaternion.copy(rq);
    hr.userData = { axis: a, kind: "rotate" };
    gRot.add(ring, hr);
    HM.rotate.push(hr);
    [1, -1].forEach((s) => {
      const g = new THREE.Group();
      g.quaternion.setFromUnitVectors(Y, dir.clone().multiplyScalar(s));
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 6), gmat(AXC[a]));
      l.position.y = 0.35;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), gmat(AXC[a]));
      b.position.y = 0.82;
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), hitMat());
      h.position.y = 0.82;
      h.userData = { axis: a, kind: "resize", sign: s };
      [l, b, h].forEach((m) => m.renderOrder = 999);
      g.add(l, b, h);
      gScale.add(g);
      HM.resize.push(h);
    });
  }
  gizmoRoot.add(gMove, gRot, gScale);
}
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
function gizmoActive() {
  return (S.mode === "edit" || S.mode === "animate") && S.sel.length > 0 && ["move", "rotate", "resize"].includes(S.tool) && !!objs[S.sel[S.sel.length - 1]];
}
function updateGizmo() {
  if (!gizmoRoot) return;
  const id = S.sel[S.sel.length - 1];
  if (!(S.sel.length && objs[id] && (S.mode === "edit" || S.mode === "animate"))) {
    gizmoRoot.visible = false;
    pivotMark.visible = false;
    return;
  }
  const o = objs[id];
  o.updateWorldMatrix(true, false);
  const tool = S.tool, show = ["move", "rotate", "resize"].includes(tool);
  gizmoRoot.visible = show;
  gMove.visible = tool === "move";
  gRot.visible = tool === "rotate";
  gScale.visible = tool === "resize";
  const org = o.getWorldPosition(new THREE.Vector3());
  let pos = org.clone();
  if (S.elements[id] && tool !== "rotate") {
    const e = S.elements[id];
    _v.set(((e.from[0] + e.to[0]) / 2 - e.origin[0]) / 16, ((e.from[1] + e.to[1]) / 2 - e.origin[1]) / 16, ((e.from[2] + e.to[2]) / 2 - e.origin[2]) / 16);
    pos = o.localToWorld(_v.clone());
  }
  const q = new THREE.Quaternion();
  if (tool === "resize" && S.elements[id]) o.getWorldQuaternion(q);
  else if (o.parent && o.parent !== modelRoot) o.parent.getWorldQuaternion(q);
  const vh = 2 * (VIEW.ortho ? orbit.dist : cam.position.distanceTo(pos)) * Math.tan(camP.fov * D2R / 2);
  const s = vh * 0.17;
  gizmoRoot.position.copy(pos);
  gizmoRoot.quaternion.copy(q);
  gizmoRoot.scale.setScalar(s);
  gizmoRoot.updateMatrixWorld(true);
  pivotMark.visible = true;
  pivotMark.position.copy(org);
  pivotMark.scale.setScalar(s * 0.09);
}
function toClient(v) {
  const r = $("#gl").getBoundingClientRect();
  const p = v.clone().project(cam);
  return { x: r.left + (p.x * 0.5 + 0.5) * r.width, y: r.top + (-p.y * 0.5 + 0.5) * r.height };
}
function selectIds(ids, mode) {
  if (mode === "add") {
    ids.forEach((i) => {
      if (!S.sel.includes(i)) S.sel.push(i);
    });
  } else if (mode === "toggle") {
    ids.forEach((i) => {
      const k = S.sel.indexOf(i);
      if (k >= 0) S.sel.splice(k, 1);
      else S.sel.push(i);
    });
  } else S.sel = ids.slice();
  updateSelVis();
  renderOutliner();
  renderProps();
  drawUV();
  renderAnimPanel();
  renderTimeline();
  applyTransforms();
  updateHint();
}
function pickAt(cx, cy) {
  const r = $("#gl").getBoundingClientRect();
  raycaster.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), cam);
  const hits = raycaster.intersectObjects(meshList, false);
  for (const h of hits) {
    const id = h.object.userData.id, el = S.elements[id];
    if (!el || !nodeVisible(id)) continue;
    const dir = DIRS[Math.floor(h.faceIndex / 2)];
    if (!dir || el.faces[dir].enabled === false) continue;
    return { id, el, dir, hit: h };
  }
  return null;
}
const raycaster = new THREE.Raycaster();
const ptrs = new Map();
let gest = null, drag = null, orb = null, painting = false, lastPaintPt = null;
function panBy(dx, dy) {
  const h = $("#view").clientHeight || 1, k = 2 * orbit.dist * Math.tan(camP.fov * D2R / 2) / h;
  const m = cam.matrixWorld.elements;
  orbit.target.x += (-m[0] * dx + m[4] * dy) * k;
  orbit.target.y += (-m[1] * dx + m[5] * dy) * k;
  orbit.target.z += (-m[2] * dx + m[6] * dy) * k;
  invalidate();
}
function orbitBy(dx, dy) {
  orbit.yaw -= dx * 8e-3;
  orbit.pitch = clamp(orbit.pitch + dy * 8e-3, -1.55, 1.55);
  invalidate();
}
function zoomBy(f) {
  orbit.dist = clamp(orbit.dist * f, 0.4, 80);
  invalidate();
}
function initPointer() {
  const c = $("#gl");
  c.addEventListener("contextmenu", (e) => e.preventDefault());
  c.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoomBy(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 12e-4)));
  }, { passive: false });
  c.addEventListener("pointerdown", (ev) => {
    c.focus({ preventScroll: true });
    try {
      c.setPointerCapture(ev.pointerId);
    } catch (e) {
    }
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    closeMenu();
    if (ptrs.size === 2) {
      cancelInteractions();
      const [a, b] = [...ptrs.values()];
      gest = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      return;
    }
    if (ptrs.size > 2) return;
    const btn = ev.button, touch = ev.pointerType !== "mouse";
    if (btn === 1 || btn === 0 && ev.shiftKey && !touch) {
      orb = { x: ev.clientX, y: ev.clientY, pan: true, moved: true };
      return;
    }
    if (btn === 2) {
      orb = { x: ev.clientX, y: ev.clientY, pan: false, moved: true };
      return;
    }
    if (VIEW.nav) {
      orb = { x: ev.clientX, y: ev.clientY, pan: false, moved: true };
      return;
    }
    if (S.mode === "paint") {
      const pk = pickAt(ev.clientX, ev.clientY);
      if (pk && paintTool3D()) {
        painting = true;
        lastPaintPt = { x: ev.clientX, y: ev.clientY };
        paint3DStart(pk);
        return;
      }
      orb = { x: ev.clientX, y: ev.clientY, pan: false, moved: false, click: true };
      return;
    }
    if (gizmoActive()) {
      gizmoRoot.updateMatrixWorld(true);
      raycaster.setFromCamera(ndcOf(ev), cam);
      const hits = raycaster.intersectObjects(HM[S.tool] || [], false);
      if (hits.length) {
        startDrag(hits[0].object.userData, ev);
        return;
      }
    }
    orb = { x: ev.clientX, y: ev.clientY, pan: false, moved: false, click: true, sx: ev.clientX, sy: ev.clientY, shift: ev.shiftKey || ev.ctrlKey || ev.metaKey };
  });
  c.addEventListener("pointermove", (ev) => {
    const p = ptrs.get(ev.pointerId);
    if (!p) {
      hoverMove(ev);
      return;
    }
    const dx = ev.clientX - p.x, dy = ev.clientY - p.y;
    p.x = ev.clientX;
    p.y = ev.clientY;
    if (ptrs.size === 2 && gest) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      zoomBy(gest.d / d);
      panBy(mx - gest.mx, my - gest.my);
      gest.d = d;
      gest.mx = mx;
      gest.my = my;
      return;
    }
    if (drag) {
      dragMove(ev);
      return;
    }
    if (painting) {
      paintMove3D(ev);
      return;
    }
    if (orb) {
      if (!orb.moved && Math.hypot(ev.clientX - orb.sx, ev.clientY - orb.sy) > 5) orb.moved = true;
      if (orb.moved) {
        if (orb.pan) panBy(dx, dy);
        else orbitBy(dx, dy);
      }
    }
  });
  const up = (ev) => {
    const had = ptrs.delete(ev.pointerId);
    if (!had) return;
    if (ptrs.size < 2) gest = null;
    if (drag) {
      endDrag();
    } else if (painting) {
      painting = false;
      paint3DEnd();
    } else if (orb) {
      if (orb.click && !orb.moved && ev.type === "pointerup" && ptrs.size === 0) clickSelect(ev, orb.shift);
      orb = null;
    }
  };
  c.addEventListener("pointerup", up);
  c.addEventListener("pointercancel", up);
}
function ndcOf(ev) {
  const r = $("#gl").getBoundingClientRect();
  return new THREE.Vector2((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
}
function cancelInteractions() {
  if (drag) endDrag();
  if (painting) {
    painting = false;
    paint3DEnd();
  }
  orb = null;
}
function hoverMove(ev) {
  if (S.mode === "paint" || !gizmoActive()) return;
}
function clickSelect(ev, add) {
  if (S.mode === "paint") {
    const pk2 = pickAt(ev.clientX, ev.clientY);
    if (pk2) {
      S.face = pk2.dir;
      selectIds([pk2.id]);
    }
    return;
  }
  const pk = pickAt(ev.clientX, ev.clientY);
  if (pk && !nodeLocked(pk.id)) {
    S.face = pk.dir;
    selectIds([pk.id], add ? "toggle" : null);
  } else if (!add) selectIds([]);
}
function startDrag(ud, ev) {
  const id = S.sel[S.sel.length - 1];
  const ids = rootSel().filter((i) => !nodeLocked(i));
  if (!ids.length) {
    toast("El elemento est\xE1 bloqueado");
    return;
  }
  if (S.mode === "animate" && !curAnimObj()) {
    toast("Primero crea una animaci\xF3n (panel Pose)");
    return;
  }
  if (ud.kind === "resize" && S.mode === "edit" && !ids.some((i) => S.elements[i])) {
    toast("Redimensionar funciona con cubos");
    return;
  }
  const unit = new THREE.Vector3(...AXV[ud.axis]).applyQuaternion(gizmoRoot.quaternion);
  const pos = gizmoRoot.position.clone(), p0 = toClient(pos), p1 = toClient(pos.clone().add(unit));
  const sv = { x: p1.x - p0.x, y: p1.y - p0.y };
  const fwd = new THREE.Vector3();
  cam.getWorldDirection(fwd);
  drag = { kind: ud.kind, axis: ud.axis, sign: ud.sign || 1, sx: ev.clientX, sy: ev.clientY, sv, applied: 0, ids, id, p0, facing: unit.dot(fwd) < 0 ? -1 : 1, theta: 0, last: Math.atan2(ev.clientY - p0.y, ev.clientX - p0.x), changed: false };
  document.body.style.cursor = "grabbing";
}
function dragMove(ev) {
  const d = drag;
  let total;
  if (d.kind === "rotate") {
    const cur = Math.atan2(ev.clientY - d.p0.y, ev.clientX - d.p0.x);
    let dt = cur - d.last;
    while (dt > Math.PI) dt -= 2 * Math.PI;
    while (dt < -Math.PI) dt += 2 * Math.PI;
    d.theta += dt;
    d.last = cur;
    total = d.theta * R2D * (d.facing < 0 ? -1 : 1);
    const sn = ev.shiftKey ? 15 : S.set.snapRot;
    if (sn > 0) total = Math.round(total / sn) * sn;
  } else {
    const sx = ev.clientX - d.sx, sy = ev.clientY - d.sy, den = d.sv.x * d.sv.x + d.sv.y * d.sv.y;
    total = den > 4 ? (sx * d.sv.x + sy * d.sv.y) / den * 16 : 0;
    const sn = ev.altKey ? 0.25 : S.set.snapPos;
    if (sn > 0) total = Math.round(total / sn) * sn;
  }
  const inc = total - d.applied;
  if (!inc) return;
  d.applied = total;
  d.changed = true;
  applyDragDelta(d, inc);
}
function applyDragDelta(d, inc) {
  const a = d.axis;
  if (S.mode === "animate") {
    d.ids.forEach((id) => animDelta(id, d.kind, a, inc, d.sign));
    applyTransforms();
    renderAnimPanel();
    renderTimeline();
    return;
  }
  if (d.kind === "move") {
    d.ids.forEach((id) => translateNode(id, a, inc));
    applyTransforms();
  } else if (d.kind === "rotate") {
    d.ids.forEach((id) => {
      nodeData(id).rotation[a] += inc;
    });
    applyTransforms();
  } else if (d.kind === "resize") {
    d.ids.forEach((id) => {
      const el = S.elements[id];
      if (!el) return;
      if (d.sign > 0) el.to[a] = Math.max(el.from[a], el.to[a] + inc);
      else el.from[a] = Math.min(el.to[a], el.from[a] + inc);
      syncBox(el);
      refreshCube(id);
    });
  }
  syncPropsLive();
  drawUV();
}
function translateNode(id, a, inc) {
  const d = nodeData(id);
  if (!d) return;
  d.origin[a] += inc;
  if (S.elements[id]) {
    d.from[a] += inc;
    d.to[a] += inc;
  } else {
    const f = findNode(id);
    f.node.kids.forEach((k) => translateNode(k.id, a, inc));
  }
}
function endDrag() {
  const d = drag;
  drag = null;
  document.body.style.cursor = "";
  if (d && d.changed) {
    commit();
    refreshAll();
  }
  invalidate();
}
function selParent() {
  const id = S.sel[S.sel.length - 1];
  if (!id) return null;
  return isGroup(id) ? id : parentId(id);
}
function opAddCube() {
  const el = makeCube();
  const p = selParent();
  if (p) {
    const g = S.groups[p];
    if (g) {
    }
  }
  addElement(el, p);
  selectIds([el.uuid]);
  rebuildScene();
  updateSelVis();
  commit();
  refreshAll();
  toast("Cubo a\xF1adido");
}
function opAddGroup() {
  const g = makeGroup();
  const p = selParent();
  if (S.sel.length && !isGroup(S.sel[S.sel.length - 1]) || S.sel.length > 1) {
    opGroupSelected();
    return;
  }
  addGroup(g, p);
  selectIds([g.uuid]);
  rebuildScene();
  commit();
  refreshAll();
  toast("Grupo a\xF1adido");
}
function opGroupSelected() {
  const ids = rootSel();
  if (!ids.length) return;
  const f0 = findNode(ids[0]), parent = f0.parent ? f0.parent.id : null, arr = f0.arr, idx = arr.indexOf(f0.node);
  const c = [0, 0, 0];
  let n = 0;
  ids.forEach((id) => {
    const q = nodeCenter(id);
    for (let i = 0; i < 3; i++) c[i] += q[i];
    n++;
  });
  const g = makeGroup({ origin: c.map((v) => num(v / n)) });
  S.groups[g.uuid] = g;
  const node = { id: g.uuid, kids: [] };
  const moved = ids.map((id) => findNode(id)).filter(Boolean);
  moved.forEach((f) => f.arr.splice(f.arr.indexOf(f.node), 1));
  arr.splice(Math.min(idx, arr.length), 0, node);
  node.kids.push(...moved.map((f) => f.node));
  selectIds([g.uuid]);
  rebuildScene();
  commit();
  refreshAll();
  toast("Agrupados en \xAB" + g.name + "\xBB");
}
function cloneTree(node) {
  const nid = uid();
  if (S.groups[node.id]) {
    const g = JSON.parse(JSON.stringify(S.groups[node.id]));
    g.uuid = nid;
    g.name = uniqueName(g.name);
    S.groups[nid] = g;
    return { id: nid, kids: node.kids.map(cloneTree) };
  }
  const e = JSON.parse(JSON.stringify(S.elements[node.id]));
  e.uuid = nid;
  e.name = uniqueName(e.name);
  S.elements[nid] = e;
  return { id: nid };
}
function opDuplicate() {
  const ids = rootSel();
  if (!ids.length) {
    toast("Selecciona algo para duplicar");
    return;
  }
  const out = [];
  ids.forEach((id) => {
    const f = findNode(id);
    const n = cloneTree(f.node);
    f.arr.splice(f.arr.indexOf(f.node) + 1, 0, n);
    out.push(n.id);
  });
  selectIds(out);
  rebuildScene();
  commit();
  refreshAll();
  toast("Duplicado");
}
function opDelete() {
  const ids = rootSel();
  if (!ids.length) return;
  ids.forEach((id) => removeNodeTree(id));
  S.sel = [];
  rebuildScene();
  commit();
  refreshAll();
  toast("Eliminado");
}
function mirrorNode(id, axis) {
  const d = nodeData(id);
  d.origin[axis] = -d.origin[axis];
  d.rotation = d.rotation.map((v, i) => i === axis ? v : -v);
  if (S.elements[id]) {
    const f = d.from[axis], t = d.to[axis];
    d.from[axis] = -t;
    d.to[axis] = -f;
  } else findNode(id).node.kids.forEach((k) => mirrorNode(k.id, axis));
}
function opMirror(axis, copy) {
  const ids = rootSel();
  if (!ids.length) {
    toast("Selecciona algo");
    return;
  }
  const out = [];
  if (copy) {
    ids.forEach((id) => {
      const f = findNode(id);
      const n = cloneTree(f.node);
      f.arr.splice(f.arr.indexOf(f.node) + 1, 0, n);
      walk([n], (x) => {
      });
      mirrorNode(n.id, axis);
      fixMirrorNames(n);
      out.push(n.id);
    });
    selectIds(out);
  } else {
    ids.forEach((id) => mirrorNode(id, axis));
  }
  rebuildScene();
  commit();
  refreshAll();
  toast(copy ? "Copia espejo creada" : "Espejo aplicado");
}
function fixMirrorNames(n) {
  walk([n], (x) => {
    const d = nodeData(x.id);
    if (!d) return;
    const m = { left: "right", right: "left", izq: "der", der: "izq", izquierdo: "derecho", derecho: "izquierdo", izquierda: "derecha", derecha: "izquierda" };
    d.name = d.name.replace(/(left|right|izquierd[oa]|derech[oa]|izq|der)/i, (s) => {
      const l = s.toLowerCase(), r = m[l] || s;
      return s[0] === s[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r;
    });
  });
}
let clip = null;
function opCopy() {
  const ids = rootSel();
  if (!ids.length) return;
  clip = ids.map((id) => JSON.parse(JSON.stringify({ node: findNode(id).node, data: collect(findNode(id).node) })));
  toast("Copiado");
}
function collect(node) {
  const o = {};
  walk([node], (n) => {
    o[n.id] = S.groups[n.id] ? { g: S.groups[n.id] } : { e: S.elements[n.id] };
  });
  return o;
}
function opPaste() {
  if (!clip) {
    toast("Nada que pegar");
    return;
  }
  const out = [], p = selParent();
  clip.forEach((c) => {
    const map = {};
    const rec = (n2) => {
      const nid = uid();
      map[n2.id] = nid;
      const src = c.data[n2.id];
      if (src.g) {
        const g = JSON.parse(JSON.stringify(src.g));
        g.uuid = nid;
        g.name = uniqueName(g.name);
        S.groups[nid] = g;
        return { id: nid, kids: (n2.kids || []).map(rec) };
      }
      const e = JSON.parse(JSON.stringify(src.e));
      e.uuid = nid;
      e.name = uniqueName(e.name);
      S.elements[nid] = e;
      return { id: nid };
    };
    const n = rec(c.node);
    const arr = p ? findNode(p).node.kids : S.outliner;
    arr.push(n);
    out.push(n.id);
  });
  selectIds(out);
  rebuildScene();
  commit();
  refreshAll();
  toast("Pegado");
}
function opNudge(axis, dir, big) {
  const ids = rootSel().filter((i) => !nodeLocked(i));
  if (!ids.length) return;
  const st = (big ? S.set.snapPos * 4 : S.set.snapPos) || 1;
  if (S.mode === "animate") {
    ids.forEach((id) => animDelta(id, "move", axis, dir * st, 1));
    applyTransforms();
    renderAnimPanel();
    renderTimeline();
    commit();
    return;
  }
  ids.forEach((id) => translateNode(id, axis, dir * st));
  applyTransforms();
  syncPropsLive();
  commit();
}
function opCenterModel() {
  const ids = Object.keys(S.elements);
  if (!ids.length) return;
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  ids.forEach((id) => {
    const e = S.elements[id];
    for (let i = 0; i < 3; i++) {
      mn[i] = Math.min(mn[i], e.from[i], e.to[i]);
      mx[i] = Math.max(mx[i], e.from[i], e.to[i]);
    }
  });
  const cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2, dy = -mn[1];
  S.outliner.forEach((n) => {
    translateNode(n.id, 0, -cx);
    translateNode(n.id, 2, -cz);
    translateNode(n.id, 1, dy);
  });
  rebuildScene();
  commit();
  refreshAll();
  toast("Modelo centrado sobre la cuadr\xEDcula");
}
function moveInto(ids, targetId, index) {
  ids = ids.filter((id) => id !== targetId && !(targetId && isAncestor(id, targetId)));
  const nodes = ids.map((id) => findNode(id)).filter(Boolean);
  nodes.forEach((f) => f.arr.splice(f.arr.indexOf(f.node), 1));
  const arr = targetId ? findNode(targetId).node.kids : S.outliner;
  const at = index == null ? arr.length : clamp(index, 0, arr.length);
  arr.splice(at, 0, ...nodes.map((f) => f.node));
  rebuildScene();
  commit();
  refreshAll();
}
